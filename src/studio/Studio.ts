import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { CompositeEntityCreationService } from "@core/CompositeEntityCreationService";
import { createDefaultSceneResetService } from "@core/createSceneResetService";
import { InteractionSystem } from "@core/InteractionSystem";
import { PluginRegistry } from "@core/PluginRegistry";
import { RenderOrchestrator } from "@core/RenderOrchestrator";
import { RuntimeScheduler } from "@core/RuntimeScheduler"; // Task25 runtime abstraction
import { EVT_RUNTIME_ENTITY_SELECTED, EVT_RUNTIME_PAUSED, EVT_RUNTIME_RESUMED, EVT_RUNTIME_SCENE_BUILT, EVT_RUNTIME_SCENE_RESET, EVT_RUNTIME_STEP, EVT_RUNTIME_TIMESCALE } from "@core/runtimeEvents";
import { getLogger } from "@core/SharedLogger";
import { UIManager } from "@core/UIManager";
import { VisibilityOrchestrator } from "@core/VisibilityOrchestrator";
import { VisualEffectsSystem } from "@core/VisualEffectsSystem";
import { World } from "@core/World";
import { ILogger } from "@interfaces/ILogger";
import { IPhysicsEngine } from "@interfaces/IPhysicsEngine";
import { SceneBuildParams, SceneBuildResult, SceneType } from "@interfaces/ISceneBuilder";
import { ISceneResetService } from "@interfaces/ISceneResetService";
import { IStudio } from "@interfaces/IStudio"; // Import IStudio
import { createRenderingContext } from "@rendering/createRenderingContext";
import { FrameLoopManager } from "@rendering/FrameLoopManager";
import type { FrameLoop } from "@rendering/FrameLoopTypes";
import type { RenderingContext } from "@rendering/RenderingContext";
import { bootstrapCore } from "./bootstrap";
import { setupStudioEventBridges } from "./eventWiring";
import { attachFrameLoop } from "./frameLoop";
import { PerformanceTracker } from "./PerformanceTracker";
import { setupStudioUI } from "./uiSetup";

export interface StudioOptions {
  performanceStatsIntervalMs?: number;
}

export class Studio implements IStudio {
  public readonly eventBus: ApplicationEventBus;
  public readonly rendering: RenderingContext;
  public physics?: IPhysicsEngine; // Optional - supplied by plugins
  public readonly ui: UIManager;
  public readonly world: World;
  public readonly renderOrchestrator: RenderOrchestrator;
  // Phase 6A: Animation loop management (replaces graphics.start/stop/addRenderCallback)
  // The default render loop created for Studio (60 FPS adaptive)
  public readonly frameLoop: FrameLoop;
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
  private perf: PerformanceTracker; // encapsulates performance metrics & panel
  private interactionSystem: InteractionSystem | null = null;
  private visualEffectsSystem?: VisualEffectsSystem;
  // Demo scene state
  private demoSceneBuilt = false;
  // Drag state now handled by InteractionSystem

  private performanceStatsIntervalMs: number; // retained for backward compatibility; delegated to PerformanceTracker
  // When true, core will skip legacy physics settings panel (plugin-provided group supersedes it)
  private __externalPhysicsSettings = false;

  constructor(physicsEngine?: IPhysicsEngine, sceneResetService: ISceneResetService = createDefaultSceneResetService(), renderingContext?: RenderingContext, options: StudioOptions = {}) {
    this.logger = getLogger(); // Use shared singleton logger
    this.eventBus = new ApplicationEventBus();
    // Use service mode by default, but allow custom RenderingContext injection
    // Note: headless: false allows mounting to DOM for visual output
    this.rendering = renderingContext ?? createRenderingContext({ logger: this.logger, headless: false });
    this.physics = physicsEngine; // Optional - will be supplied by plugins if needed
    this.world = new World();
    this.ui = new UIManager();
    try {
      this.ui.setWorld(this.world);
    } catch {
      /* ignore group inspection */
    }
    this.renderOrchestrator = new RenderOrchestrator(this.rendering);
    // Phase 6A: Initialize FrameLoopManager and create default 60 FPS render loop
    const frameLoopManager = new FrameLoopManager();
    this.frameLoop = frameLoopManager.createLoop({ fpsHint: 60 });
    this.visibilityOrchestrator = new VisibilityOrchestrator(this.rendering, this.ui);
    // PluginRegistry will be initialized in start() after physics is ready

    this.performanceStatsIntervalMs = Math.max(100, options.performanceStatsIntervalMs ?? 500);
    this.perf = new PerformanceTracker(this.eventBus, this.logger, { intervalMs: this.performanceStatsIntervalMs });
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

    // Bootstrap core systems (physics, plugins, control panels, entity creation)
    await bootstrapCore(this);

    // Legacy plugin parameter panel removed (Task24 final migration). Provider required going forward.

    // Setup UI (extracted helper)
    setupStudioUI(this);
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

    // Visual effects are now handled by RenderingContext.effects (VisualEffectsBus)
    // No need for separate VisualEffectsSystem - effects bus is integrated
    attachFrameLoop(this);

    setupStudioEventBridges(this);
    this.logger.info("Studio: Event bridges installed. Application started.");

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
        graphics: {
          getScene: () => this.rendering.scene,
          getCamera: () => this.rendering.camera,
          highlightSelection: (id: string | null) => {
            if (id) {
              this.rendering.selection.select(id);
            } else {
              this.rendering.selection.deselect();
            }
          },
          getMesh: (id: string) => this.rendering.registry.get(id),
        },
        eventBus: this.eventBus,
      });
    } catch {
      /* ignore if three mock missing */
    }
  }

  // setupUI moved to uiSetup.ts helper (setupStudioUI)

  // Enhanced application loop methods
  public getDeltaTime(): number {
    return this.currentDeltaTime;
  }

  public pause(): void {
    this.isPausedState = true;
    this.frameLoop.stop();
    this.logger.info("Studio: Application paused");
    this.eventBus.publish(EVT_RUNTIME_PAUSED, {});
    try {
      this.ui.updatePausedState?.(true);
    } catch {
      /* ignore */
    }
  }

  public resume(): void {
    this.isPausedState = false;
    this.frameLoop.start();
    this.logger.info("Studio: Application resumed");
    this.eventBus.publish(EVT_RUNTIME_RESUMED, {});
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
    this.eventBus.publish(EVT_RUNTIME_TIMESCALE, { scale });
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
    this.eventBus.publish(EVT_RUNTIME_STEP, {});
  }

  public getPerformanceMetrics() {
    return this.perf.snapshot();
  }

  // Enable a lightweight performance stats panel appended to body or provided container
  public enablePerformanceStatsPanel(container?: HTMLElement) {
    return this.perf.enablePanel(container);
  }

  // Scene interaction methods
  public selectEntity(id: string): void {
    if (this.interactionSystem) {
      this.interactionSystem.selectEntity(id);
    } else {
      this.rendering.selection.select(id);
      this.eventBus.publish(EVT_RUNTIME_ENTITY_SELECTED, { id });
    }
  }

  private clearSelection(): void {
    if (this.interactionSystem) {
      this.interactionSystem.clearSelection();
    } else {
      this.rendering.selection.deselect();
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
      const scene = this.rendering.scene;
      // Infrastructure is now managed by InfrastructureService, no callback needed
      const summary = this.safeSceneReset.reset(scene);
      this.logger.info?.("Studio: safe scene reset complete", summary);
    } catch (e) {
      this.logger.error?.("Studio: safe scene reset failed", e);
    }
    this.eventBus.publish(EVT_RUNTIME_SCENE_RESET, {});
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
        this.eventBus.publish(EVT_RUNTIME_SCENE_BUILT, { total: result.entityCount });
      }
      return result;
    } catch (e) {
      this.logger.error?.("Studio: buildScene failed", e);
      return { success: false, entityCount: 0, error: (e as Error).message };
    }
  }

  // Performance metrics logic moved to PerformanceTracker
}
