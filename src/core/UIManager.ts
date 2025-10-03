import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { Pane } from "tweakpane";
import { IUIManager } from "../interfaces/IUIManager";
import { Entity } from "./Entity";
import { World } from "./World";

export class UIManager implements IUIManager {
  private pane: Pane;
  private pluginFolder: any;
  private settingsFolder: any;
  private simulationFolder: any;
  private physicsFolder: any;
  private creationService: IEntityCreationService | null = null;
  // Legacy plugin parameter panel removed (Task24 final migration)
  // Control panel provider aggregated state: groupId -> paramId -> value
  private controlPanelState: Record<string, Record<string, any>> = {};
  // Track providers already initialized to avoid duplicate folder creation (performance safeguard)
  private initializedProviderIds: Set<string> = new Set();
  // Track provider-created folders for clean removal during plugin switching
  private providerFolders: any[] = [];

  private worldRef: World | null = null;

  constructor(world?: World) {
    this.pane = new Pane();
    this.setupInitialUI();
    // DOM level start button (non-tweakpane) wiring if present - dispatch custom event
    if (typeof document !== "undefined") {
      const btn = document.getElementById("start-sim-btn");
      btn?.addEventListener("click", () => {
        window.dispatchEvent(new Event("studio-start-simulation"));
      });
    }
  }

  private setupInitialUI(): void {
    // Create main UI sections
    this.pluginFolder = this.pane.addFolder({ title: "Plugin Selection" });
    this.settingsFolder = this.pane.addFolder({
      title: "Application Settings",
    });
    this.simulationFolder = this.pane.addFolder({
      title: "Simulation Controls",
    });
    this.physicsFolder = this.pane.addFolder({ title: "Physics Settings" });
  }

  /**
   * Remove the legacy core-managed physics settings folder once a plugin supplies
   * a replacement physicsSettings control panel group.
   */
  public removeLegacyPhysicsPanel(): void {
    try {
      if (this.physicsFolder && typeof this.physicsFolder.dispose === "function") {
        this.physicsFolder.dispose();
      }
    } catch {
      /* ignore disposal errors */
    }
    // After disposal we clear reference; explicit undefined avoids any-cast
    this.physicsFolder = undefined;
  }

  public getPane(): Pane {
    return this.pane;
  }

  public setupPluginSelection(plugins: Array<{ getName(): string }>, onPluginChange: (pluginName: string) => void): void {
    if (plugins.length === 0) return;

    // Create dropdown options from plugin names
    const pluginOptions: { [key: string]: string } = {};
    plugins.forEach((plugin) => {
      const name = plugin.getName();
      pluginOptions[name] = name;
    });

    // Create the dropdown
    const pluginSelection = { activePlugin: plugins[0].getName() };
    this.pluginFolder
      .addBinding(pluginSelection, "activePlugin", {
        label: "Active Plugin",
        options: pluginOptions,
      })
      .on("change", (ev: any) => {
        onPluginChange(ev.value);
      });
  }

  public setupApplicationSettings(settings: { theme: string; backgroundColor: string }, onSettingsChange: (settings: any) => void): void {
    // Theme selection
    this.settingsFolder
      .addBinding(settings, "theme", {
        label: "Theme",
        options: {
          Light: "light",
          Dark: "dark",
        },
      })
      .on("change", (ev: any) => {
        onSettingsChange({ ...settings, theme: ev.value });
      });

    // Background color
    this.settingsFolder
      .addBinding(settings, "backgroundColor", {
        label: "Background Color",
      })
      .on("change", (ev: any) => {
        onSettingsChange({ ...settings, backgroundColor: ev.value });
      });
  }

  /**
   * Inject an entity creation service (provided by a plugin via registry).
   */
  public setEntityCreationService(service: IEntityCreationService): void {
    this.creationService = service;
  }

  /**
   * Provide a world reference for spawn operations (set by Studio after world creation).
   */
  public setWorld(world: World): void {
    this.worldRef = world;
  }

  /**
   * Generic plugin parameter panel creation (Task23 UI integration).
   * Uses neutral naming ("Plugin Parameters") to avoid plugin-specific coupling.
   * Subsequent calls with the same key replace the folder.
   */
  // setupPluginParameters removed (Task24 final migration): provider model only

  /**
   * Consume parameter groups from a plugin-provided control panel provider (incremental Task24 UI decoupling).
   * Does NOT remove existing panels; can coexist during migration.
   */
  public setupControlPanels(provider: import("@interfaces/IControlPanelProvider").IControlPanelProvider): void {
    if (!provider) return;
    // Avoid any-cast: narrow structurally to objects exposing readonly providerId: string
    const pid = (function resolveProviderId(p: unknown): string {
      if (p && typeof p === "object" && "providerId" in p) {
        const v = (p as { providerId?: unknown }).providerId;
        if (typeof v === "string" && v.trim().length) return v;
      }
      return "__unknown_provider";
    })(provider);
    if (this.initializedProviderIds.has(pid)) {
      // Provider already initialized – skip rebuilding folders to avoid DOM / listener churn.
      return;
    }
    try {
      const groups = provider.getParameterGroups?.() || [];
      groups.forEach((group) => this.addControlPanelGroup(provider, group));
      this.initializedProviderIds.add(pid);
    } catch (e) {
      if (typeof console !== "undefined") console.warn?.("UIManager.setupControlPanels failed", e);
    }
  }

  /**
   * Aggregate multiple control panel providers deterministically.
   * Ordering:
   * 1. Providers sorted by providerId (case-insensitive)
   * 2. Groups within provider sorted by group id
   * 3. Parameters within group sorted by parameter id before binding
   * Also removes legacy physics panel if any provider supplies a physicsSettings group.
   */
  public setupControlPanelsAggregated(providers: import("@interfaces/IControlPanelProvider").IControlPanelProvider[]): void {
    if (!Array.isArray(providers) || providers.length === 0) return;
    interface GroupDef {
      id: string;
      title: string;
      schema: Array<{ id: string; label: string; type?: string; defaultValue?: any; min?: number; max?: number; step?: number; options?: any[] }>;
      actions?: Array<{ id: string; label: string; handler: (state: Record<string, any>) => void }>;
    }
    interface ProviderLike {
      providerId?: string;
      getParameterGroups?: () => GroupDef[];
    }
    const isProvider = (p: unknown): p is ProviderLike => !!p && typeof p === "object" && "getParameterGroups" in p;
    const getPid = (p: ProviderLike) => (p.providerId && p.providerId.trim().length ? p.providerId : "__unknown_provider");
    const toLower = (s: string | undefined) => (s ? s.toLowerCase() : "");

    const safeProviders: ProviderLike[] = providers.filter(isProvider).sort((a, b) => toLower(a.providerId).localeCompare(toLower(b.providerId)));

    // Early physicsSettings detection
    if (safeProviders.some((p) => (p.getParameterGroups?.() || []).some((g) => g.id === "physicsSettings"))) {
      this.removeLegacyPhysicsPanel();
    }

    for (const provider of safeProviders) {
      const groups = provider.getParameterGroups?.() || [];
      groups.sort((g1, g2) => g1.id.localeCompare(g2.id));
      for (const group of groups) {
        if (Array.isArray(group.schema)) {
          group.schema.sort((p1, p2) => p1.id.localeCompare(p2.id));
        }
        // Reuse existing method which expects the wider provider type
        this.addControlPanelGroup(provider, group);
      }
      this.initializedProviderIds.add(getPid(provider));
    }
  }

  /**
   * Clear all provider-created control panel folders.
   * Used when switching plugins to remove previous plugin's UI.
   */
  public clearProviderPanels(): void {
    // Dispose of all provider-created folders
    this.providerFolders.forEach((folder) => {
      try {
        if (folder && typeof folder.dispose === "function") {
          folder.dispose();
        }
      } catch (_e) {
        // Ignore disposal errors
      }
    });

    // Clear tracking arrays and state
    this.providerFolders = [];
    this.initializedProviderIds.clear();
    this.controlPanelState = {};
  }

  /**
   * Update control panels to show only the active plugin's parameters.
   * This is the main method called by PluginActivationBridge during plugin switching.
   */
  public updateActivePluginPanels(activePlugin: import("@interfaces/ISimulationPlugin").ISimulationPlugin): void {
    // Clear existing provider panels
    this.clearProviderPanels();

    // Get the control panel provider from the active plugin
    const provider = activePlugin?.getControlPanelProvider?.();
    if (!provider) {
      return; // No provider means no panels to show
    }

    // Set up panels for the active plugin only
    this.setupControlPanels(provider);
  }

  private addControlPanelGroup(provider: { updateParameter?: (groupId: string, paramId: string, value: any) => void } | { providerId?: string; getParameterGroups?: () => any }, g: any): void {
    const folderOptions: any = { title: g.title };
    if (g.collapsed !== undefined) {
      folderOptions.expanded = !g.collapsed;
    }
    const folder = this.pane.addFolder(folderOptions);

    // Track provider-created folders for cleanup during plugin switching
    this.providerFolders.push(folder);

    if (!this.controlPanelState[g.id]) this.controlPanelState[g.id] = {};
    g.schema.forEach((def: any) => this.addControlPanelParameter(provider, g.id, folder, def));
    (g.actions || []).forEach((a: any) => this.addControlPanelAction(g.id, folder, a));
  }

  private addControlPanelParameter(provider: { updateParameter?: (groupId: string, paramId: string, value: any) => void } | { providerId?: string }, groupId: string, folder: any, def: any): void {
    const paramKey = def.id;
    if (this.controlPanelState[groupId][paramKey] === undefined) {
      this.controlPanelState[groupId][paramKey] = def.defaultValue;
    }
    const bindingTarget = this.controlPanelState[groupId];
    const common: any = { label: def.label };
    const hasUpdateParameter = (p: any): p is { updateParameter: (groupId: string, paramId: string, value: any) => void } => p && typeof p.updateParameter === "function";
    const onChange = (ev: any) => {
      if (hasUpdateParameter(provider)) {
        provider.updateParameter(groupId, paramKey, ev.value);
      }
    };
    if (def.type === "number") {
      if (typeof def.min === "number") common.min = def.min;
      if (typeof def.max === "number") common.max = def.max;
      if (typeof def.step === "number") common.step = def.step;
      folder.addBinding(bindingTarget, paramKey, common).on("change", onChange);
    } else if (def.type === "select") {
      const opts: Record<string, any> = {};
      (def.options || []).forEach((o: any) => (opts[String(o.value ?? o.label ?? o)] = o.value ?? o.label ?? o));
      folder.addBinding(bindingTarget, paramKey, { ...common, options: opts }).on("change", onChange);
    } else {
      folder.addBinding(bindingTarget, paramKey, common).on("change", onChange);
    }
  }

  private addControlPanelAction(groupId: string, folder: any, a: any): void {
    folder.addButton({ title: a.label }).on("click", () => {
      try {
        a.handler({ ...this.controlPanelState[groupId] });
      } catch (e) {
        if (typeof console !== "undefined") console.warn?.("ControlPanel action handler error", a.id, e);
      }
    });
  }

  /** Retrieve deep copy of provider-driven control panel state (for tests). */
  public __test_getControlPanelState(): Record<string, Record<string, any>> {
    const copy: Record<string, Record<string, any>> = {};
    Object.keys(this.controlPanelState).forEach((g) => (copy[g] = { ...this.controlPanelState[g] }));
    return copy;
  }

  /** Internal helper used by UI button & test hook to perform spawn using current parameter state. */
  // spawnFromCurrentState removed (Task24) – spawning now only via provider actions.

  // ---------------- TEST HOOKS (Task23) ----------------
  /** Set a plugin parameter programmatically for testing (mutates live state object). */
  /** Delegated programmatic API for spawning physics-enabled entities (Phase 2). */
  public createPhysicsObject(
    // re-exporting underlying creation shape for forward compatibility
    params: import("@interfaces/PhysicsCreationParams").PhysicsCreationParamsBase
  ): Entity {
    if (!this.creationService) {
      throw new Error("UIManager: No entity creation service registered");
    }
    return this.creationService.createPhysicsObject(params);
  }
  // getPluginParameters removed (legacy panel retired)

  /** Test hook: set a control panel parameter directly (provider-backed). */
  public __test_setControlPanelValue(groupId: string, paramId: string, value: any): void {
    if (!this.controlPanelState[groupId]) return;
    this.controlPanelState[groupId][paramId] = value;
  }

  public setupSimulationControls(api: {
    getTimeScale(): number;
    setTimeScale(scale: number): void;
    isPaused(): boolean;
    pause(): void;
    resume(): void;
    stepOnce(): void;
    resetScene?: () => void;
  }): void {
    if (!this.simulationFolder) return;

    const state = {
      paused: api.isPaused(),
      timeScale: api.getTimeScale(),
      status: api.isPaused() ? "Paused" : "Running",
    };

    // Start Simulation button (explicit start trigger via DOM custom event). Does NOT directly resume; relies on Studio listener.
    this.simulationFolder.addButton({ title: "Start Simulation" }).on("click", () => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("studio-start-simulation"));
      } else {
        // Non-DOM environment fallback
        api.resume();
      }
    });

    // Play/Pause toggle
    this.simulationFolder.addBinding(state, "paused", { label: "Paused" }).on("change", (ev: any) => {
      if (ev.value) {
        api.pause();
      } else {
        api.resume();
      }
      state.paused = api.isPaused();
      state.status = state.paused ? "Paused" : "Running";
      this.updateSimulationStatusDisplay(state.status);
    });

    // Read-only status display (bind to status string)
    this.simulationFolder.addBinding(state, "status", {
      label: "Status",
      readonly: true,
    });

    // Time scale slider (0.1x to 4x)
    this.simulationFolder
      .addBinding(state, "timeScale", {
        label: "Time Scale",
        min: 0.1,
        max: 4,
        step: 0.1,
      })
      .on("change", (ev: any) => {
        api.setTimeScale(ev.value);
        state.timeScale = api.getTimeScale();
      });

    // Single step button
    this.simulationFolder.addButton({ title: "Step Once" }).on("click", () => {
      api.stepOnce();
    });

    if (api.resetScene) {
      this.simulationFolder.addButton({ title: "Reset Scene" }).on("click", () => api.resetScene && api.resetScene());
    }
  }

  public setupPhysicsSettings(api: {
    getGravity(): { x: number; y: number; z: number };
    setGravity(g: { x: number; y: number; z: number }): void;
    getTimestep(): number;
    setTimestep(dt: number): void;
  }): void {
    if (!this.physicsFolder) return;
    const state = {
      gx: api.getGravity().x,
      gy: api.getGravity().y,
      gz: api.getGravity().z,
      timestep: api.getTimestep(),
    };

    const updateGravity = () => {
      api.setGravity({ x: state.gx, y: state.gy, z: state.gz });
    };

    this.physicsFolder
      .addBinding(state, "gx", {
        label: "Gravity X",
        min: -50,
        max: 50,
        step: 0.1,
      })
      .on("change", updateGravity);
    this.physicsFolder
      .addBinding(state, "gy", {
        label: "Gravity Y",
        min: -50,
        max: 50,
        step: 0.1,
      })
      .on("change", updateGravity);
    this.physicsFolder
      .addBinding(state, "gz", {
        label: "Gravity Z",
        min: -50,
        max: 50,
        step: 0.1,
      })
      .on("change", updateGravity);

    this.physicsFolder
      .addBinding(state, "timestep", {
        label: "Timestep (s)",
        min: 1 / 240,
        max: 1 / 30,
        step: 0.0001,
      })
      .on("change", (ev: any) => {
        api.setTimestep(ev.value);
      });
  }

  // External sync point so Studio can reflect pause/resume changes triggered elsewhere
  public updatePausedState(paused: boolean): void {
    try {
      // Find the existing paused binding & status binding if present
      const status = paused ? "Paused" : "Running";
      this.updateSimulationStatusDisplay(status);
    } catch {
      /* silent */
    }
  }

  private updateSimulationStatusDisplay(status: string): void {
    if (typeof document === "undefined") return;
    let badge = document.getElementById("simulation-state-indicator");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "simulation-state-indicator";
      badge.style.position = "fixed";
      badge.style.left = "8px";
      badge.style.bottom = "8px";
      badge.style.padding = "4px 8px";
      badge.style.font = "12px sans-serif";
      badge.style.borderRadius = "4px";
      badge.style.background = "rgba(0,0,0,0.6)";
      badge.style.color = "#fff";
      badge.style.zIndex = "9999";
      document.body.appendChild(badge);
    }
    // Only touch DOM if content actually changes (micro-optimization)
    const desiredText = `Simulation: ${status}`;
    if (badge.textContent !== desiredText) badge.textContent = desiredText;
    const desiredBg = status === "Running" ? "rgba(0,128,0,0.7)" : "rgba(128,0,0,0.7)";
    if (badge.style.background !== desiredBg) badge.style.background = desiredBg;
  }
}
