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
  private demoFolder: any;
  private creationService: IEntityCreationService | null = null;
  private parameterFolders: Map<string, any> = new Map();
  private pluginParameterState: Record<string, any> = {};
  // Control panel provider aggregated state: groupId -> paramId -> value
  private controlPanelState: Record<string, Record<string, any>> = {};
  // Test hook: expose last parameter folder title for assertions
  public __test_lastParameterFolderTitle: string | null = null;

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
    this.demoFolder = this.pane.addFolder({ title: "Demo Scenes" });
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
  public setupPluginParameters(key: string, schema: import("@interfaces/IParameterSchema").IParameterSchema, onChange?: (state: Record<string, any>) => void): void {
    if (!schema) return;
    // Remove existing folder for key if present
    const existing = this.parameterFolders.get(key);
    try {
      existing?.dispose?.();
    } catch {
      /* ignore */
    }
    const folderTitle = "Plugin Parameters";
    const folder = this.pane.addFolder({ title: folderTitle });
    this.__test_lastParameterFolderTitle = folderTitle;
    this.parameterFolders.set(key, folder);

    // Build initial state from defaults
    const state: Record<string, any> = {};
    for (const k of Object.keys(schema)) {
      state[k] = schema[k].default;
    }
    this.pluginParameterState = state;

    // Group folders (optional) — for simplicity keep flat; grouping can be added later
    Object.entries(schema).forEach(([paramKey, def]) => {
      const bindingTarget = state;
      const common: any = { label: def.label };
      if (def.type === "number") {
        if (typeof def.min === "number") common.min = def.min;
        if (typeof def.max === "number") common.max = def.max;
        if (typeof def.step === "number") common.step = def.step;
        folder.addBinding(bindingTarget, paramKey, common).on("change", () => onChange?.({ ...state }));
      } else if (def.type === "select") {
        const opts: Record<string, string> = {};
        (def.options || []).forEach((o) => (opts[o] = o));
        folder.addBinding(bindingTarget, paramKey, { ...common, options: opts }).on("change", () => onChange?.({ ...state }));
      } else {
        folder.addBinding(bindingTarget, paramKey, common).on("change", () => onChange?.({ ...state }));
      }
    });

    // Spawn button (generic). Only added if an entity creation service exists and required core params present.
    folder.addButton({ title: "Spawn" }).on("click", () => {
      this.spawnFromCurrentState();
    });
  }

  /**
   * Consume parameter groups from a plugin-provided control panel provider (incremental Task24 UI decoupling).
   * Does NOT remove existing panels; can coexist during migration.
   */
  public setupControlPanels(provider: import("@interfaces/IControlPanelProvider").IControlPanelProvider): void {
    if (!provider) return;
    try {
      const groups = provider.getParameterGroups?.() || [];
      groups.forEach((g) => {
        // Create a folder per group
        const folder = this.pane.addFolder({ title: g.title });
        // Initialize state bucket
        if (!this.controlPanelState[g.id]) this.controlPanelState[g.id] = {};
        g.schema.forEach((def) => {
          const paramKey = def.id;
          // seed default
          if (this.controlPanelState[g.id][paramKey] === undefined) {
            this.controlPanelState[g.id][paramKey] = def.defaultValue;
          }
          const bindingTarget = this.controlPanelState[g.id];
          const common: any = { label: def.label };
          if (def.type === "number") {
            if (typeof def.min === "number") common.min = def.min;
            if (typeof def.max === "number") common.max = def.max;
            if (typeof def.step === "number") common.step = def.step;
            folder.addBinding(bindingTarget, paramKey, common).on("change", (ev: any) => {
              provider.updateParameter?.(g.id, paramKey, ev.value);
            });
          } else if (def.type === "select") {
            const opts: Record<string, any> = {};
            (def.options || []).forEach((o) => (opts[String(o.value ?? o.label ?? o)] = o.value ?? o.label ?? o));
            folder.addBinding(bindingTarget, paramKey, { ...common, options: opts }).on("change", (ev: any) => {
              provider.updateParameter?.(g.id, paramKey, ev.value);
            });
          } else if (def.type === "boolean") {
            folder.addBinding(bindingTarget, paramKey, common).on("change", (ev: any) => {
              provider.updateParameter?.(g.id, paramKey, ev.value);
            });
          } else {
            // string fallback
            folder.addBinding(bindingTarget, paramKey, common).on("change", (ev: any) => {
              provider.updateParameter?.(g.id, paramKey, ev.value);
            });
          }
        });
        // Actions
        (g.actions || []).forEach((a) => {
          folder.addButton({ title: a.label }).on("click", () => {
            try {
              a.handler({ ...this.controlPanelState[g.id] });
            } catch (e) {
              if (typeof console !== "undefined") console.warn?.("ControlPanel action handler error", a.id, e);
            }
          });
        });
      });
    } catch (e) {
      if (typeof console !== "undefined") console.warn?.("UIManager.setupControlPanels failed", e);
    }
  }

  /** Retrieve deep copy of provider-driven control panel state (for tests). */
  public __test_getControlPanelState(): Record<string, Record<string, any>> {
    const copy: Record<string, Record<string, any>> = {};
    Object.keys(this.controlPanelState).forEach((g) => (copy[g] = { ...this.controlPanelState[g] }));
    return copy;
  }

  /** Internal helper used by UI button & test hook to perform spawn using current parameter state. */
  private spawnFromCurrentState(): void {
    const state = this.pluginParameterState || {};
    if (!this.creationService) return;
    // Delegation path (now mandatory): plugin service owns parameter interpretation & branching.
    if (this.worldRef && (this.creationService as unknown as { createFromUIState?: (s: Record<string, any>, w: World) => void }).createFromUIState) {
      const creationSvc = this.creationService as unknown as { createFromUIState?: (s: Record<string, any>, w: World) => void };
      if (typeof creationSvc.createFromUIState === "function") {
        try {
          creationSvc.createFromUIState(state, this.worldRef);
        } catch (e) {
          if (typeof console !== "undefined") {
            console.warn?.("UIManager.spawnFromCurrentState: plugin createFromUIState threw", e);
          }
        }
      }
    }
  }

  // ---------------- TEST HOOKS (Task23) ----------------
  /** Set a plugin parameter programmatically for testing (mutates live state object). */
  public __test_setParameter(key: string, value: any): void {
    if (!this.pluginParameterState) return;
    (this.pluginParameterState as Record<string, unknown>)[key] = value;
  }
  /** Trigger a spawn using the current parameter state (bypasses Tweakpane button). */
  public __test_triggerSpawn(): void {
    this.spawnFromCurrentState();
  }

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

  /** Retrieve current plugin parameter state (shallow copy). */
  public getPluginParameters(): Record<string, any> {
    return { ...(this.pluginParameterState || {}) };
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

  public setupDemoScenes(api: {
    buildScene(
      scene: string,
      params: {
        rows: number;
        blocksPerRow: number;
        spacing: number;
        jitter?: number;
      }
    ): void;
  }): void {
    if (!this.demoFolder) return;
    // Tower parameters now live in plugin parameter panel (Task23 migration).
    // Provide a single build button that reads from pluginParameterState if present, else fallback defaults.
    this.demoFolder.addButton({ title: "Build Tower (Plugin Params)" }).on("click", () => {
      const src = this.pluginParameterState || {};
      const tower = {
        rows: src.rows ?? 5,
        blocksPerRow: src.blocksPerRow ?? 5,
        spacing: src.spacing ?? 1.2,
        jitter: src.jitter ?? 0.05,
      };
      api.buildScene("tower", tower);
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
    badge.textContent = `Simulation: ${status}`;
    badge.style.background = status === "Running" ? "rgba(0,128,0,0.7)" : "rgba(128,0,0,0.7)";
  }
}
