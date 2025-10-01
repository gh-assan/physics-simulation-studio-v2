import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { CompositeEntityCreationService } from "@core/CompositeEntityCreationService";
import { createDefaultGraphicsManager } from "@core/createGraphicsManager";
import { createDefaultSceneResetService } from "@core/createSceneResetService";
import { InteractionSystem } from "@core/InteractionSystem";
import { PluginRegistry } from "@core/PluginRegistry";
import { RenderOrchestrator } from "@core/RenderOrchestrator";
import { RuntimeScheduler } from "@core/RuntimeScheduler"; // Task25 runtime abstraction
import { getLogger } from "@core/SharedLogger";
import { UIManager } from "@core/UIManager";
import { VisibilityOrchestrator } from "@core/VisibilityOrchestrator";
import { VisualEffectsSystem } from "@core/VisualEffectsSystem";
import { World } from "@core/World";
import { IGraphicsManager } from "@interfaces/IGraphicsManager";
import { ILogger } from "@interfaces/ILogger";
import { IPhysicsEngine } from "@interfaces/IPhysicsEngine";
import { SceneBuildParams, SceneBuildResult, SceneType } from "@interfaces/ISceneBuilder";
import { ISceneResetService } from "@interfaces/ISceneResetService";
import { IStudio } from "@interfaces/IStudio"; // Import IStudio
import { GENERATED_PLUGINS } from "@plugins/__generated__/plugin-descriptors";

export interface StudioOptions {
  performanceStatsIntervalMs?: number;
}

export class Studio implements IStudio {
  public readonly eventBus: ApplicationEventBus;
  public readonly graphics: IGraphicsManager;
  public physics: IPhysicsEngine; // removed readonly to allow lazy substitution
  public readonly ui: UIManager;
  public readonly world: World;
  public readonly renderOrchestrator: RenderOrchestrator;
  // Runtime scheduler replaces direct physics stepping (Task25)
  private readonly runtimeScheduler: RuntimeScheduler = new RuntimeScheduler();
  public readonly visibilityOrchestrator: VisibilityOrchestrator;
  public readonly logger: ILogger; // Declare the logger

  // Exposed composite entity creation service (Task23 test expectation). Assigned during start() once plugins register.
  public entityCreation?: CompositeEntityCreationService;

  // PluginRegistry will be initialized after physics engine
  private _pluginRegistry: PluginRegistry | null = null;

  // Application loop state
  private isPausedState = false;
  private lastFrameTime = 0;
  private currentDeltaTime: number = 1 / 60; // Default to 60 FPS initially
  private timeScale = 1;
  private singleStepRequested = false;
  private performanceMetrics = {
    fps: 60,
    frameTime: 1 / 60,
    totalFrames: 0,
    fpsHistory: [] as number[],
  };
  private lastPerfEventTime = 0;
  private perfPanel?: { dispose: () => void };
  private interactionSystem: InteractionSystem | null = null;
  private visualEffectsSystem?: VisualEffectsSystem;
  // Demo scene state
  private demoSceneBuilt = false;
  // Drag state now handled by InteractionSystem

  private performanceStatsIntervalMs: number;
  // When true, core will skip legacy physics settings panel (plugin-provided group supersedes it)
  private __externalPhysicsSettings = false;

  constructor(
    physicsEngine?: IPhysicsEngine,
    sceneResetService: ISceneResetService = createDefaultSceneResetService(),
    graphicsManager: IGraphicsManager = createDefaultGraphicsManager(),
    options: StudioOptions = {}
  ) {
    this.logger = getLogger(); // Use shared singleton logger
    this.eventBus = new ApplicationEventBus();
    this.graphics = graphicsManager;
    this.physics = physicsEngine ?? this.createDefaultPhysicsEngine();
    this._physicsLazy = !physicsEngine; // mark if we supplied placeholder
    this.world = new World();
    this.ui = new UIManager();
    try {
      this.ui.setWorld(this.world);
    } catch {
      /* ignore group inspection */
    }
    this.renderOrchestrator = new RenderOrchestrator(this.graphics);
    this.visibilityOrchestrator = new VisibilityOrchestrator(this.graphics, this.ui);
    // PluginRegistry will be initialized in start() after physics is ready

    this.performanceStatsIntervalMs = Math.max(100, options.performanceStatsIntervalMs ?? 500);
    this.logger.info("Studio: Core systems initialized.");
    this.safeSceneReset = sceneResetService; // assign injected implementation
  }
  private safeSceneReset: ISceneResetService;

  // Task25: expose runtime scheduler for plugins (service bag style access)
  public getRuntimeScheduler(): RuntimeScheduler {
    return this.runtimeScheduler;
  }

  public get pluginRegistry(): PluginRegistry {
    if (!this._pluginRegistry) {
      throw new Error("PluginRegistry not initialized. Call start() first.");
    }
    return this._pluginRegistry;
  }

  async start(): Promise<void> {
    this.logger.info("Studio: Application starting...");

    // If physics is the lightweight placeholder we created, attempt lazy dynamic load of real adapter
    if (this._physicsLazy) {
      try {
        const mod = await import("@plugins/rigid-body/PhysicsEngineAdapter");
        if (mod?.PhysicsEngineAdapter) {
          this.logger.info("Studio: Lazy loading PhysicsEngineAdapter");
          const adapter: IPhysicsEngine = new mod.PhysicsEngineAdapter(this.logger);
          this.physics = adapter; // internal reassignment acceptable during bootstrap
          this._physicsLazy = false;
        }
      } catch (e) {
        this.logger.warn?.("Studio: Failed to lazy load PhysicsEngineAdapter, continuing with placeholder", e);
      }
    }

    try {
      await this.physics.init();
      this.logger.info("Studio: Physics engine initialized.");
      this._pluginRegistry = new PluginRegistry(this, this.physics.getWorldHandle());
      this.logger.info("Studio: Plugin registry initialized.");
    } catch (error) {
      this.logger.error("Studio: Failed to initialize physics engine:", error);
    }

    // Static plugin registration path (Task 14) - unconditional, tests should use real PluginRegistry now.
    try {
      // Narrow structural typing: allow optional presence without any-cast
      const maybeRegistry: { registerGenerated?: (plugins: any[]) => void } = this.pluginRegistry;
      if (typeof maybeRegistry.registerGenerated === "function") {
        maybeRegistry.registerGenerated(GENERATED_PLUGINS);
        this.logger.info(`Studio: Registered ${GENERATED_PLUGINS.length} static plugins.`);
      } else {
        this.logger.info("Studio: Plugin registry missing registerGenerated – skipping static registration.");
      }
    } catch (e) {
      this.logger.error("Studio: Static plugin registration failed", e);
    }

    // Wire first available entity creation service into UIManager
    try {
      const services = this.pluginRegistry.getEntityCreationServices();
      if (services && services.length > 0) {
        // Always use composite (it now fans out createFromUIState). Keeps behavior uniform.
        const composite = new CompositeEntityCreationService(services);
        this.entityCreation = composite;
        this.ui.setEntityCreationService(composite);
        this.logger.info(`Studio: Bound composite entity creation service (${services.length} provider(s)).`);
      }
    } catch {
      /* ignore service wiring errors */
    }

    // Detect control panel providers (incremental UI decoupling). If at least one provider is found we skip
    // the legacy single schema panel to prevent duplicate parameter + spawn controls.
    // Internal marker retained for potential future conditional fallback logic. Prefixed with underscore to satisfy
    // noUnusedVariables rule while documenting intent.
    let _providerRegistered = false; // intentionally unused (future hook)
    // Control panel provider (incremental UI decoupling). If plugin exposes getControlPanelProvider(), consume it.
    try {
      const plugins = this.pluginRegistry.getPlugins();
      for (const p of plugins) {
        // Structural detection without any-cast by probing property then binding function
        const candidate: unknown = (p as unknown as Record<string, unknown>)["getControlPanelProvider"]; // property access only
        if (typeof candidate === "function") {
          let provider: unknown;
          try {
            provider = (candidate as () => unknown).call(p);
          } catch {
            provider = undefined;
          }
          const hasGroups = (obj: unknown): obj is { getParameterGroups: () => any[] } => {
            return !!obj && typeof (obj as { getParameterGroups?: unknown }).getParameterGroups === "function";
          };
          if (hasGroups(provider)) {
            // UIManager expects IControlPanelProvider shape; methods are structurally present.
            this.ui.setupControlPanels(provider as unknown as import("@interfaces/IControlPanelProvider").IControlPanelProvider);
            this.logger.info(`Studio: Control panel provider registered from plugin '${p.getName?.()}'`);
            _providerRegistered = true; // retained for potential future use (e.g., conditional legacy fallback)
            try {
              // Structural access without any-cast: provider already passed hasGroups() so getParameterGroups exists
              const groupsProvider = provider as { getParameterGroups: () => any[] };
              const groups = groupsProvider.getParameterGroups();
              // Detect new physicsSettings group id (Task24 migration)
              if (groups.some((g: any) => g.id === "physicsSettings")) {
                this.__externalPhysicsSettings = true;
                try {
                  this.ui.removeLegacyPhysicsPanel?.();
                } catch {
                  /* ignore panel removal errors */
                }
              }
            } catch {
              /* ignore group inspection */
            }
          }
        }
      }
    } catch (e) {
      this.logger.warn?.("Studio: Control panel provider setup failed", e);
    }

    // Legacy plugin parameter panel removed (Task24 final migration). Provider required going forward.

    // Setup UI (DOM buttons will dispatch custom events rather than using global any-cast hooks)
    this.setupUI();
    this.logger.info("Studio: UI initialized.");

    // Allow scheduler to publish runtime performance metrics via event bus
    // Provide event bus to scheduler (adapter for generic publish signature)
    const knownPublish = this.eventBus.publish.bind(this.eventBus) as <_K extends keyof any>(e: any, p: any) => void;
    this.runtimeScheduler.setEventBus({
      publish: (evt: string, payload: any) => {
        // Rely on underlying bus validation; swallow if invalid key
        try {
          knownPublish(evt, payload);
        } catch {
          /* ignore invalid */
        }
      },
    });
    await this.runtimeScheduler.initAll();

    // Start the main update/render loop with enhanced timing
    this.lastFrameTime = performance.now();
    // Register auxiliary visualization renderers (only generic or cross-plugin visuals here)
    // VelocityVectorRenderer now registered within its owning plugin (RigidBodyPlugin) to avoid upward dependency.
    // Set up visual effects boundary & delegate before render callbacks
    this.visualEffectsSystem = new VisualEffectsSystem(this.graphics);
    this.graphics.attachVisualEffects(this.visualEffectsSystem);

    this.graphics.addRenderCallback((_ignored) => {
      const currentTime = performance.now();
      let rawDelta = (currentTime - this.lastFrameTime) / 1000;
      if (rawDelta <= 0) rawDelta = 0.000001; // guard
      this.lastFrameTime = currentTime;

      // Apply pause / single-step logic
      if (this.isPausedState && !this.singleStepRequested) {
        return; // fully paused
      }

      // Determine effective delta with time scaling
      const scaled = rawDelta * this.timeScale;
      this.currentDeltaTime = scaled;

      // Reset single-step if it was requested
      const wasSingleStep = this.singleStepRequested;
      this.singleStepRequested = false;

      // Update metrics based on unscaled raw delta (real frame time)
      this.updatePerformanceMetrics(rawDelta);

      // Throttled performance metric event (every ~500ms) regardless of pause state if frames advance
      const nowMs = currentTime;
      if (nowMs - this.lastPerfEventTime >= this.performanceStatsIntervalMs) {
        this.lastPerfEventTime = nowMs;
        const snapshot = this.getPerformanceMetrics();
        this.eventBus.publish("performance-stats", {
          fps: snapshot.fps,
          frameTime: snapshot.frameTime,
          totalFrames: snapshot.totalFrames,
        });
      }

      // Task25 NOTE: physics stepping now expected to be performed by a runtime loop contributed
      // by the physics plugin (PhysicsSystem or adapter). Studio only advances scheduler + ECS world.
      try {
        // Advance plugin-provided runtime loops (engine agnostic)
        this.runtimeScheduler.tick(this.currentDeltaTime);
        // Execute ECS systems once per frame supplying delta in milliseconds (World.run drives systems)
        const dtMs = this.currentDeltaTime * 1000;
        this.world.run?.(dtMs);
      } catch {
        /* swallow loop/system execution errors to keep frame rendering */
      }
      // TODO Task25: Remove physics world argument once RenderOrchestrator boundary updated (ALLOW_DOMAIN_REF: transitional)
      try {
        this.renderOrchestrator.update(this.physics.getWorldHandle(), this.currentDeltaTime);
      } catch {
        /* ignore render errors */
      }

      // Advance visual effects (collision flashes etc.)
      this.visualEffectsSystem?.update();

      if (wasSingleStep && this.isPausedState) {
        // remain paused after single step
        return;
      }
    });
    this.graphics.start();

    // Subscribe to synthetic collision events for visual flash (typed payload)
    this.eventBus.subscribe("collision", (payload) => {
      const ids: string[] = [];
      if (payload.a) ids.push(payload.a);
      if (payload.b) ids.push(payload.b);
      this.graphics.flashCollision(ids);
    });
    this.logger.info("Studio: Graphics manager started.");

    // Simulation start trigger (explicit UI start button)
    this.eventBus.subscribe("simulation-start", () => {
      if (this.isPausedState) {
        // Ensure running state; resume() itself publishes application-resumed
        this.resume();
      } else {
        // Idempotent semantics: still announce resumed so listeners relying on it fire
        this.eventBus.publish("application-resumed", {});
      }
    });

    // Bridge DOM custom event -> event bus (plain HTML button). Single definitive listener (no duplication).
    if (typeof window !== "undefined") {
      window.addEventListener("studio-start-simulation", () => {
        this.logger.info("Studio: Received studio-start-simulation DOM event");
        if (this.isPausedState) {
          this.resume(); // emits application-resumed
        } else {
          this.eventBus.publish("application-resumed", {}); // idempotent notification
        }
        this.eventBus.publish("simulation-start", {}); // semantic start event
      });
    }

    this.logger.info("Studio: Application started.");

    // Development-only debug handle to inspect studio & call methods manually (no any-casts)
    try {
      if (typeof window !== "undefined") {
        // Declare a narrowed type guard approach
        const w = window as unknown as { __studio?: Studio };
        if (!w.__studio) {
          w.__studio = this;
        }
      }
    } catch {
      /* ignore debug exposure errors */
    }

    // Initialize interaction system (raycaster & pointer are encapsulated inside InteractionSystem; Studio should not construct THREE.Raycaster directly)
    try {
      this.interactionSystem = InteractionSystem.createWithThree({
        graphics: this.graphics,
        eventBus: this.eventBus,
      });
    } catch {
      /* ignore if three mock missing */
    }
  }

  private setupUI(): void {
    // Setup plugin selection dropdown (only if plugin registry is available)
    if (this._pluginRegistry) {
      const plugins = this._pluginRegistry.getPlugins();
      this.ui.setupPluginSelection(plugins, (pluginName: string) => {
        this.logger.info(`Studio: Plugin changed to ${pluginName}`);
        // TODO: Implement plugin switching logic
        this.eventBus.publish("plugin-changed", { pluginName });
      });
    }

    // Setup application settings
    const defaultSettings = {
      theme: "dark",
      backgroundColor: "#2c2c2c",
    };

    this.ui.setupApplicationSettings(defaultSettings, (settings: any) => {
      this.logger.info("Studio: Application settings changed", settings);
      // Apply background color to renderer
      if (settings.backgroundColor) {
        this.graphics.setBackgroundColor(settings.backgroundColor);
      }
      this.eventBus.publish("settings-changed", settings);
    });

    // Simulation controls UI
    this.ui.setupSimulationControls({
      getTimeScale: () => this.getTimeScale(),
      setTimeScale: (s: number) => this.setTimeScale(s),
      isPaused: () => this.isPaused(),
      pause: () => this.pause(),
      resume: () => this.resume(),
      stepOnce: () => this.stepOnce(),
      resetScene: () => this.resetScene(),
    });

    // Legacy physics settings panel removed (Task25). All configuration must come from control panel providers.
    // Compatibility NOTE: If no provider supplies physicsSettings group, no gravity/timestep UI will appear.
    // A future fallback provider could be injected externally if desired.
  }

  // Enhanced application loop methods
  public getDeltaTime(): number {
    return this.currentDeltaTime;
  }

  public pause(): void {
    this.isPausedState = true;
    this.graphics.stop();
    this.logger.info("Studio: Application paused");
    this.eventBus.publish("application-paused", {});
    try {
      this.ui.updatePausedState?.(true);
    } catch {
      /* ignore */
    }
  }

  public resume(): void {
    this.isPausedState = false;
    this.graphics.start();
    this.logger.info("Studio: Application resumed");
    this.eventBus.publish("application-resumed", {});
    try {
      this.ui.updatePausedState?.(false);
    } catch {
      /* ignore */
    }
  }

  public isPaused(): boolean {
    return this.isPausedState;
  }

  // Simulation control methods
  public setTimeScale(scale: number): void {
    if (scale <= 0) scale = 0.0001; // prevent zero divide
    this.timeScale = scale;
    this.eventBus.publish("time-scale-changed", { scale });
  }

  public getTimeScale(): number {
    return this.timeScale;
  }

  public stepOnce(): void {
    if (!this.isPausedState) {
      // If running, pause first to achieve deterministic single frame
      this.pause();
    }
    this.singleStepRequested = true;
    this.eventBus.publish("single-step", {});
  }

  public getPerformanceMetrics(): typeof this.performanceMetrics {
    return { ...this.performanceMetrics };
  }

  // Enable a lightweight performance stats panel appended to body or provided container
  public enablePerformanceStatsPanel(container?: HTMLElement): {
    dispose: () => void;
  } {
    if (this.perfPanel) return this.perfPanel; // idempotent
    const target = container || (typeof document !== "undefined" ? document.body : null);
    if (!target) {
      this.logger.warn?.("Studio: Cannot enable performance panel (no DOM available)");
      return {
        dispose: () => {
          /* noop */
        },
      };
    }
    const el = document.createElement("div");
    el.style.position = "fixed";
    el.style.right = "8px";
    el.style.bottom = "8px";
    el.style.padding = "6px 8px";
    el.style.background = "rgba(0,0,0,0.6)";
    el.style.color = "#0f0";
    el.style.font = "12px monospace";
    el.style.border = "1px solid #0f0";
    el.style.borderRadius = "4px";
    el.dataset["perfPanel"] = "true";
    el.textContent = "perf: -- fps";
    target.appendChild(el);
    const update = (p: { fps: number; frameTime: number; totalFrames: number }) => {
      el.textContent = `fps:${p.fps.toFixed(1)} frame:${(p.frameTime * 1000).toFixed(2)}ms total:${p.totalFrames}`;
    };
    this.eventBus.subscribe("performance-stats", update);
    const dispose = () => {
      this.eventBus.unsubscribe("performance-stats", update);
      el.remove();
      if (this.perfPanel?.dispose === dispose) this.perfPanel = undefined;
    };
    this.perfPanel = { dispose };
    return this.perfPanel;
  }

  // Scene interaction methods
  public selectEntity(id: string): void {
    if (this.interactionSystem) {
      this.interactionSystem.selectEntity(id);
    } else {
      this.graphics.highlightSelection(id);
      this.eventBus.publish("entity-selected", { id });
    }
  }

  private clearSelection(): void {
    if (this.interactionSystem) {
      this.interactionSystem.clearSelection();
    } else {
      this.graphics.highlightSelection(null);
    }
  }

  // Pointer interaction (invoked by UI layer / tests)
  public handlePointerDown(evt: {
    clientX: number;
    clientY: number;
    target: {
      getBoundingClientRect: () => {
        left: number;
        top: number;
        width: number;
        height: number;
      };
    };
  }): void {
    this.interactionSystem?.handlePointerDown(evt);
  }

  public getSelectedEntityId(): string | null {
    return this.interactionSystem?.getSelectedEntityId() ?? null;
  }

  public getDragState(): {
    entityId: string;
    screenX: number;
    screenY: number;
  } | null {
    return this.interactionSystem?.getDragState() || null;
  }

  public startDrag(entityId: string, screenX: number, screenY: number): void {
    this.interactionSystem?.startDrag(entityId, screenX, screenY);
  }

  public updateDrag(screenX: number, screenY: number): void {
    this.interactionSystem?.updateDrag(screenX, screenY);
  }

  public endDrag(): void {
    this.interactionSystem?.endDrag();
  }

  public resetScene(): void {
    // Use explicit world clear API
    try {
      this.world.clear();
    } catch (err) {
      this.logger.warn?.("Studio: resetScene world.clear() issue", err);
    }
    try {
      const scene = this.graphics.getScene();
      const summary = this.safeSceneReset.reset(scene, () => this.graphics.ensureInfrastructure());
      this.logger.info?.("Studio: safe scene reset complete", summary);
    } catch (e) {
      this.logger.error?.("Studio: safe scene reset failed", e);
    }
    this.eventBus.publish("scene-reset", {});
  }

  /**
   * Register an external renderer after Studio initialization (Task25 – runtime abstraction helper).
   * This delegates to the internal RenderOrchestrator while maintaining a stable public API.
   */
  public registerExternalRenderer(renderer: { render: (dt?: number) => void }): void {
    try {
      // Adapt minimal renderer to orchestrator contract (expects update/clear/dispose methods).
      const adapted: any = {
        render: renderer.render,
        update: (_dt?: number) => {
          /* no-op update */
        },
        clear: () => {
          /* no-op clear */
        },
        dispose: () => {
          /* no-op dispose */
        },
      };
      this.renderOrchestrator.registerRenderer(adapted);
      this.logger.info?.("Studio: External renderer registered.");
    } catch (e) {
      this.logger.warn?.("Studio: Failed to register external renderer", e);
    }
  }

  // Task 18: New generic scene build API delegating to plugin-provided scene builder abstraction.
  public async buildScene(scene: SceneType | string, params: SceneBuildParams): Promise<SceneBuildResult> {
    // Guard: ensure plugin registry initialized
    if (!this._pluginRegistry) {
      return {
        success: false,
        entityCount: 0,
        error: "PluginRegistry not initialized",
      };
    }
    const builder = this._pluginRegistry.getActiveSceneBuilder?.();
    if (!builder || !builder.canBuildScene(scene)) {
      return {
        success: false,
        entityCount: 0,
        message: "Unsupported scene type",
      };
    }
    try {
      const result = await builder.buildScene(scene, params);
      if (result.success && (scene === SceneType.TOWER || scene === "tower")) {
        this.eventBus.publish("demo-scene-built", {
          total: result.entityCount,
        });
      }
      return result;
    } catch (e) {
      this.logger.error?.("Studio: buildScene failed", e);
      return { success: false, entityCount: 0, error: (e as Error).message };
    }
  }

  private updatePerformanceMetrics(deltaTime: number): void {
    this.performanceMetrics.totalFrames++;
    this.performanceMetrics.frameTime = deltaTime;

    // Calculate FPS
    const fps = deltaTime > 0 ? 1 / deltaTime : 0;
    this.performanceMetrics.fps = fps;

    // Keep a rolling average of FPS over the last 60 frames
    this.performanceMetrics.fpsHistory.push(fps);
    if (this.performanceMetrics.fpsHistory.length > 60) {
      this.performanceMetrics.fpsHistory.shift();
    }

    // Update average FPS
    if (this.performanceMetrics.fpsHistory.length > 0) {
      const avgFps = this.performanceMetrics.fpsHistory.reduce((a, b) => a + b, 0) / this.performanceMetrics.fpsHistory.length;
      this.performanceMetrics.fps = avgFps;
    }

    /** Create default physics engine - temporary bridge during core boundary hardening */
  }

  private _physicsLazy = false;

  private createDefaultPhysicsEngine(): IPhysicsEngine {
    // Minimal placeholder implementation; provides stable shape until real adapter loaded.
    const fallbackWorld = {
      // Provide stub APIs used by RigidBodyCreationService to avoid runtime errors.
      createRigidBody: () => ({
        translation: () => ({ x: 0, y: 0, z: 0 }),
        setTranslation: () => {},
        setLinvel: () => {},
        setGravityScale: () => {},
        wakeUp: () => {},
      }),
      createCollider: () => ({}),
      gravity: { x: 0, y: -9.81, z: 0 },
    };
    const placeholder: IPhysicsEngine = {
      init: async () => {},
      isInitialized: () => false,
      getWorldHandle: () => fallbackWorld,
      step: () => {},
      setTimestep: () => {},
      getTimestep: () => 1 / 60,
      getGravity: () => ({ x: fallbackWorld.gravity.x, y: fallbackWorld.gravity.y, z: fallbackWorld.gravity.z }),
      setGravity: (g: { x: number; y: number; z: number }) => {
        fallbackWorld.gravity.x = g.x;
        fallbackWorld.gravity.y = g.y;
        fallbackWorld.gravity.z = g.z;
      },
    };
    return placeholder;
  }
}
