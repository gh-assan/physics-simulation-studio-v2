import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { Pane } from "tweakpane";
import { IUIManager } from "../interfaces/IUIManager";
import { Entity } from "./Entity";
import { SimulationStatusBadge } from "./SimulationStatusBadge";

export class UIManager implements IUIManager {
  private pane: Pane;
  private pluginFolder: any;
  private simulationFolder: any;
  private creationService: IEntityCreationService | null = null;
  // Control panel provider aggregated state: groupId -> paramId -> value
  private controlPanelState: Record<string, Record<string, any>> = {};
  // Track providers already initialized to avoid duplicate folder creation (performance safeguard)
  private initializedProviderIds: Set<string> = new Set();
  // Track provider-created folders for clean removal during plugin switching
  private providerFolders: any[] = [];
  private statusBadge: SimulationStatusBadge = new SimulationStatusBadge();

  constructor() {
    this.pane = new Pane();
    this.setupInitialUI();
  }

  private setupInitialUI(): void {
    // Create main UI sections
    this.pluginFolder = this.pane.addFolder({ title: "Plugin Selection" });
    this.simulationFolder = this.pane.addFolder({
      title: "Simulation Controls",
    });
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

  /**
   * Inject an entity creation service (provided by a plugin via registry).
   */
  public setEntityCreationService(service: IEntityCreationService): void {
    this.creationService = service;
  }

  /**
   * Consume parameter groups from a plugin-provided control panel provider.
   * Can coexist with other panels during migration.
   */
  public setupControlPanels(provider: import("@interfaces/IControlPanelProvider").IControlPanelProvider): void {
    // Delegate to aggregated method with single provider
    this.setupControlPanelsAggregated([provider]);
  }

  /**
   * Aggregate multiple control panel providers deterministically.
   * Ordering:
   * 1. Providers sorted by providerId (case-insensitive)
   * 2. Groups within provider sorted by group id
   * 3. Parameters within group sorted by parameter id before binding
   */
  public setupControlPanelsAggregated(providers: import("@interfaces/IControlPanelProvider").IControlPanelProvider[]): void {
    if (!Array.isArray(providers) || providers.length === 0) return;

    // Helper to get provider ID
    const getProviderId = (p: import("@interfaces/IControlPanelProvider").IControlPanelProvider): string => {
      return p.providerId?.trim() || "__unknown_provider";
    };

    // Sort providers by ID (case-insensitive)
    const sortedProviders = [...providers].sort((a, b) => getProviderId(a).toLowerCase().localeCompare(getProviderId(b).toLowerCase()));

    // Process each provider
    for (const provider of sortedProviders) {
      const pid = getProviderId(provider);

      // Skip if already initialized to avoid DOM churn
      if (this.initializedProviderIds.has(pid)) {
        continue;
      }

      try {
        const groups = provider.getParameterGroups?.() || [];
        // Sort groups by ID
        groups.sort((g1, g2) => g1.id.localeCompare(g2.id));

        for (const group of groups) {
          // Sort parameters by ID
          if (Array.isArray(group.schema)) {
            group.schema.sort((p1, p2) => p1.id.localeCompare(p2.id));
          }
          this.addControlPanelGroup(provider, group);
        }

        this.initializedProviderIds.add(pid);
      } catch (e) {
        if (typeof console !== "undefined") {
          console.warn?.("UIManager.setupControlPanelsAggregated failed for provider", pid, e);
        }
      }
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

  /** Delegated programmatic API for spawning physics-enabled entities. */
  public createPhysicsObject(params: import("@interfaces/PhysicsCreationParams").PhysicsCreationParamsBase): Entity {
    if (!this.creationService) {
      throw new Error("UIManager: No entity creation service registered");
    }
    return this.creationService.createPhysicsObject(params);
  }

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

    const state: {
      paused: boolean;
      timeScale: number;
      status: "Paused" | "Running";
    } = {
      paused: api.isPaused(),
      timeScale: api.getTimeScale(),
      status: api.isPaused() ? "Paused" : "Running",
    };

    // Play/Pause toggle
    this.simulationFolder.addBinding(state, "paused", { label: "Paused" }).on("change", (ev: any) => {
      if (ev.value) {
        api.pause();
      } else {
        api.resume();
      }
      state.paused = api.isPaused();
      state.status = state.paused ? "Paused" : "Running";
      this.statusBadge.update(state.status);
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
    // Legacy method - physics settings now provided by plugin control panels
    // Retained for interface compatibility but not actively used
    return;
  }

  // External sync point so Studio can reflect pause/resume changes triggered elsewhere
  public updatePausedState(paused: boolean): void {
    try {
      const status: "Paused" | "Running" = paused ? "Paused" : "Running";
      this.statusBadge.update(status);
    } catch {
      /* silent */
    }
  }
}
