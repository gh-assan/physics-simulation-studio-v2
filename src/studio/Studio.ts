import { ApplicationEventBus } from '@core/ApplicationEventBus';
import { CompositeEntityCreationService } from '@core/CompositeEntityCreationService';
import { createDefaultGraphicsManager } from '@core/createGraphicsManager';
import { createDefaultSceneResetService } from '@core/createSceneResetService';
import { InteractionSystem } from '@core/InteractionSystem';
import { PhysicsEngine } from '@core/PhysicsEngine';
import { PluginRegistry } from '@core/PluginRegistry';
import { RenderOrchestrator } from '@core/RenderOrchestrator';
import { getLogger } from '@core/SharedLogger';
import { UIManager } from '@core/UIManager';
import { VisibilityOrchestrator } from '@core/VisibilityOrchestrator';
import { VisualEffectsSystem } from '@core/VisualEffectsSystem';
import { World } from '@core/World';
import { IGraphicsManager } from '@interfaces/IGraphicsManager';
import { ILogger } from '@interfaces/ILogger';
import { ISceneResetService } from '@interfaces/ISceneResetService';
import { IStudio } from '@interfaces/IStudio'; // Import IStudio
import { GENERATED_PLUGINS } from '@plugins/__generated__/plugin-descriptors';
import { VelocityVectorRenderer } from '@plugins/rigid-body/VelocityVectorRenderer';
// Fallback physics component imports (Task 16 temporary integration path)
import { Position } from '@plugins/rigid-body/components/Position';
import { PhysicsBody } from '@plugins/rigid-body/components/PhysicsBody';

export interface StudioOptions {
  performanceStatsIntervalMs?: number;
}

export class Studio implements IStudio {
  public readonly eventBus: ApplicationEventBus;
  public readonly graphics: IGraphicsManager;
  public readonly physics: PhysicsEngine;
  public readonly ui: UIManager;
  public readonly world: World;
  public readonly renderOrchestrator: RenderOrchestrator;
  public readonly visibilityOrchestrator: VisibilityOrchestrator;
  public readonly logger: ILogger; // Declare the logger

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

  constructor(
    sceneResetService: ISceneResetService = createDefaultSceneResetService(),
    graphicsManager: IGraphicsManager = createDefaultGraphicsManager(),
    options: StudioOptions = {},
  ) {
    this.logger = getLogger(); // Use shared singleton logger
    this.eventBus = new ApplicationEventBus();
    this.graphics = graphicsManager;
    this.physics = new PhysicsEngine(this.logger);
    this.ui = new UIManager();
    this.world = new World();
    this.renderOrchestrator = new RenderOrchestrator(this.graphics);
    this.visibilityOrchestrator = new VisibilityOrchestrator(this.graphics, this.ui);
    // PluginRegistry will be initialized in start() after physics is ready

    this.performanceStatsIntervalMs = Math.max(100, options.performanceStatsIntervalMs ?? 500);
    this.logger.info('Studio: Core systems initialized.');
    this.safeSceneReset = sceneResetService; // assign injected implementation
  }
  private safeSceneReset: ISceneResetService;

  public get pluginRegistry(): PluginRegistry {
    if (!this._pluginRegistry) {
      throw new Error('PluginRegistry not initialized. Call start() first.');
    }
    return this._pluginRegistry;
  }

  async start(): Promise<void> {
    this.logger.info('Studio: Application starting...');

    // Initialize physics engine first
    try {
      await this.physics.init();
      this.logger.info('Studio: Physics engine initialized.');

      // Now initialize plugin registry with the ready physics world
      this._pluginRegistry = new PluginRegistry(this, this.physics.getWorld());
      this.logger.info('Studio: Plugin registry initialized.');
    } catch (error) {
      this.logger.error('Studio: Failed to initialize physics engine:', error);
      // Continue without physics for basic rendering
    }

    // Static plugin registration path (Task 14) - unconditional, tests should use real PluginRegistry now.
    try {
      // Narrow structural typing: allow optional presence without any-cast
      const maybeRegistry: { registerGenerated?: (plugins: any[]) => void } = this.pluginRegistry;
      if (typeof maybeRegistry.registerGenerated === 'function') {
        maybeRegistry.registerGenerated(GENERATED_PLUGINS);
        this.logger.info(`Studio: Registered ${GENERATED_PLUGINS.length} static plugins.`);
      } else {
        this.logger.info('Studio: Plugin registry missing registerGenerated – skipping static registration.');
      }
    } catch (e) {
      this.logger.error('Studio: Static plugin registration failed', e);
    }

    // Wire first available entity creation service into UIManager
    try {
      const services = this.pluginRegistry.getEntityCreationServices();
      if (services.length > 0) {
        const composite = new CompositeEntityCreationService(services);
        this.ui.setEntityCreationService(composite);
        this.logger.info(`Studio: Bound composite entity creation service with ${services.length} providers.`);
      }
    } catch {/* ignore service wiring errors */ }

    // Setup UI (DOM buttons will dispatch custom events rather than using global any-cast hooks)
    this.setupUI();
    this.logger.info('Studio: UI initialized.');

    // Start the main update/render loop with enhanced timing
    this.lastFrameTime = performance.now();
    // Register auxiliary visualization renderers
    try {
      const velocityRenderer = new VelocityVectorRenderer(this.graphics, this.world);
      this.renderOrchestrator.registerRenderer(velocityRenderer);
    } catch {/* ignore visualization registration errors in test env */ }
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
        this.eventBus.publish('performance-stats', {
          fps: snapshot.fps,
          frameTime: snapshot.frameTime,
          totalFrames: snapshot.totalFrames,
        });
      }

      if (this.physics.isInitialized()) {
        this.physics.step(); // Advance the physics simulation
        // Task 16: Temporary fallback integration layer.
        // Until full Rapier body creation & PhysicsSystem transform sync are active in the main runtime,
        // we apply a minimal gravity + velocity integration directly to ECS Position components for
        // entities lacking a concrete rapierBody. This enables visible motion after the Start Simulation
        // event and allows integration tests to verify falling behavior.
        try {
          this.applyFallbackPhysicsIntegration();
        } catch {/* swallow integration issues to avoid breaking main loop */ }
        this.renderOrchestrator.update(this.physics.getWorld(), this.currentDeltaTime);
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
    this.eventBus.subscribe('collision', (payload) => {
      const ids: string[] = [];
      if (payload.a) ids.push(payload.a);
      if (payload.b) ids.push(payload.b);
      this.graphics.flashCollision(ids);
    });
    this.logger.info('Studio: Graphics manager started.');

    // Simulation start trigger (explicit UI start button)
    this.eventBus.subscribe('simulation-start', () => {
      if (this.isPausedState) {
        this.resume();
      } else {
        // If already running, still emit resumed semantics for idempotence diagnostics
        this.eventBus.publish('application-resumed', {});
      }
    });
    // Bridge DOM custom event -> event bus (for plain HTML button). Avoid any casts.
    if (typeof window !== 'undefined') {
      window.addEventListener('studio-start-simulation', () => {
        // Diagnostic log for test visibility (logger handles filtering)
        this.logger.info('Studio: Received studio-start-simulation DOM event');
        this.eventBus.publish('simulation-start', {});
      });
    }

    this.logger.info('Studio: Application started.');

    // Development-only debug handle to inspect studio & call methods manually (no any-casts)
    try {
      if (typeof window !== 'undefined') {
        // Declare a narrowed type guard approach
        const w = window as unknown as { __studio?: Studio };
        if (!w.__studio) {
          w.__studio = this;
        }
      }
    } catch { /* ignore debug exposure errors */ }

    // Initialize interaction system (raycaster & pointer are encapsulated inside InteractionSystem; Studio should not construct THREE.Raycaster directly)
    try {
      this.interactionSystem = InteractionSystem.createWithThree({
        graphics: this.graphics,
        eventBus: this.eventBus,
      });
    } catch { /* ignore if three mock missing */ }
  }

  private setupUI(): void {
    // Setup plugin selection dropdown (only if plugin registry is available)
    if (this._pluginRegistry) {
      const plugins = this._pluginRegistry.getPlugins();
      this.ui.setupPluginSelection(plugins, (pluginName: string) => {
        this.logger.info(`Studio: Plugin changed to ${pluginName}`);
        // TODO: Implement plugin switching logic
        this.eventBus.publish('plugin-changed', { pluginName });
      });
    }

    // Setup application settings
    const defaultSettings = {
      theme: 'dark',
      backgroundColor: '#2c2c2c',
    };

    this.ui.setupApplicationSettings(defaultSettings, (settings: any) => {
      this.logger.info('Studio: Application settings changed', settings);
      // Apply background color to renderer
      if (settings.backgroundColor) {
        this.graphics.setBackgroundColor(settings.backgroundColor);
      }
      this.eventBus.publish('settings-changed', settings);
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

    // Physics settings UI
    this.ui.setupPhysicsSettings({
      getGravity: () => this.physics.getGravity(),
      setGravity: (g) => {
        this.physics.setGravity(g);
        this.eventBus.publish('physics-settings-changed', { gravity: g });
      },
      getTimestep: () => this.physics.getTimestep(),
      setTimestep: (dt) => {
        this.physics.setTimestep(dt);
        this.eventBus.publish('physics-settings-changed', { timestep: dt });
      },
    });

    // Demo scenes UI
    this.ui.setupDemoScenes({
      buildTower: (p) => this.buildTower(p),
    });
  }

  // Enhanced application loop methods
  public getDeltaTime(): number {
    return this.currentDeltaTime;
  }

  public pause(): void {
    this.isPausedState = true;
    this.graphics.stop();
    this.logger.info('Studio: Application paused');
    this.eventBus.publish('application-paused', {});
    try { this.ui.updatePausedState?.(true); } catch { /* ignore */ }
  }

  public resume(): void {
    this.isPausedState = false;
    this.graphics.start();
    this.logger.info('Studio: Application resumed');
    this.eventBus.publish('application-resumed', {});
    try { this.ui.updatePausedState?.(false); } catch { /* ignore */ }
  }

  public isPaused(): boolean {
    return this.isPausedState;
  }

  // Simulation control methods
  public setTimeScale(scale: number): void {
    if (scale <= 0) scale = 0.0001; // prevent zero divide
    this.timeScale = scale;
    this.eventBus.publish('time-scale-changed', { scale });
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
    this.eventBus.publish('single-step', {});
  }

  public getPerformanceMetrics(): typeof this.performanceMetrics {
    return { ...this.performanceMetrics };
  }


  // Enable a lightweight performance stats panel appended to body or provided container
  public enablePerformanceStatsPanel(container?: HTMLElement): { dispose: () => void } {
    if (this.perfPanel) return this.perfPanel; // idempotent
    const target = container || (typeof document !== 'undefined' ? document.body : null);
    if (!target) {
      this.logger.warn?.('Studio: Cannot enable performance panel (no DOM available)');
      return { dispose: () => { /* noop */ } };
    }
    const el = document.createElement('div');
    el.style.position = 'fixed';
    el.style.right = '8px';
    el.style.bottom = '8px';
    el.style.padding = '6px 8px';
    el.style.background = 'rgba(0,0,0,0.6)';
    el.style.color = '#0f0';
    el.style.font = '12px monospace';
    el.style.border = '1px solid #0f0';
    el.style.borderRadius = '4px';
    el.dataset['perfPanel'] = 'true';
    el.textContent = 'perf: -- fps';
    target.appendChild(el);
    const update = (p: { fps: number; frameTime: number; totalFrames: number }) => {
      el.textContent = `fps:${p.fps.toFixed(1)} frame:${(p.frameTime * 1000).toFixed(2)}ms total:${p.totalFrames}`;
    };
    this.eventBus.subscribe('performance-stats', update);
    const dispose = () => {
      this.eventBus.unsubscribe('performance-stats', update);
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
      this.eventBus.publish('entity-selected', { id });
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
  public handlePointerDown(evt: { clientX: number; clientY: number; target: { getBoundingClientRect: () => { left: number; top: number; width: number; height: number } } }): void {
    this.interactionSystem?.handlePointerDown(evt);
  }

  public getSelectedEntityId(): string | null {
    return this.interactionSystem?.getSelectedEntityId() ?? null;
  }

  public getDragState(): { entityId: string; screenX: number; screenY: number; } | null {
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
      this.logger.warn?.('Studio: resetScene world.clear() issue', err);
    }
    try {
      const scene = this.graphics.getScene();
      const summary = this.safeSceneReset.reset(scene, () => this.graphics.ensureInfrastructure());
      this.logger.info?.('Studio: safe scene reset complete', summary);
    } catch (e) {
      this.logger.error?.('Studio: safe scene reset failed', e);
    }
    this.eventBus.publish('scene-reset', {});
  }

  // Demo scene builder: constructs a tower of blocks using the rigid-body plugin components via UIManager API.
  public buildTower(params: { rows: number; blocksPerRow: number; spacing: number; jitter?: number }): void {
    const { rows, blocksPerRow, spacing, jitter = 0 } = params;
    if (rows <= 0 || blocksPerRow <= 0) return;
    let count = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < blocksPerRow; c++) {
        const x = (c - (blocksPerRow - 1) / 2) * spacing + (Math.random() * 2 - 1) * jitter;
        const y = r * spacing * 1.1 + 0.5; // slight vertical spacing
        const z = (Math.random() * 2 - 1) * jitter;
        const entity = this.ui.createPhysicsObject({
          shape: 'cube',
          size: { x: 1, y: 1, z: 1 },
          mass: 1,
          friction: 0.5,
          restitution: 0.1,
          position: { x, y, z },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          world: this.world,
        });
        // Eagerly create a matching mesh so selection/highlight visuals are available immediately
        try {
          this.graphics.createPhysicsObject(entity.id, 'cube', { x, y, z }, { width: 1, height: 1, depth: 1 });
        } catch { /* ignore if graphics creation fails in test environment */ }
        count++;
      }
    }
    this.demoSceneBuilt = true;
    this.eventBus.publish('demo-scene-built', { total: count });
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
  }

  /**
   * Task 16: Temporary fallback physics integration.
   * Applies a basic gravity + Euler integration to entities that have a Position + PhysicsBody
   * but whose PhysicsBody.rapierBody is still undefined (i.e., before full Rapier body wiring).
   * This keeps runtime behavior (falling objects) observable after Start Simulation so tests
   * can validate motion. Once real Rapier body creation & PhysicsSystem transform synchronization
   * are fully wired, this method should be removed (see Task 15/16 decommission note).
   */
  private applyFallbackPhysicsIntegration(): void {
    const entities = this.world.getEntities?.() || [];
    if (!entities.length) return;
    // Derive gravity from PhysicsEngine (already source of truth)
    const g = this.physics.getGravity();
    const dt = this.currentDeltaTime || 1 / 60;
    for (const ent of entities) {
      const pos = ent.getComponent(Position);
      const body = ent.getComponent(PhysicsBody);
      if (!pos || !body) continue;
      // Skip if real rapier body is present (avoid double integration once real system active)
      if (body.rapierBody) continue;

      // Initialize velocity storage lazily on PhysicsBody component
  // Augment PhysicsBody with velocity fields lazily (TypeScript index signature workaround)
  const pb: any = body as unknown as { vx?: number; vy?: number; vz?: number; linearDamping?: number; angularDamping?: number };
  if (pb.vx === undefined) pb.vx = 0;
  if (pb.vy === undefined) pb.vy = 0;
  if (pb.vz === undefined) pb.vz = 0;

      // Simple gravity integration (semi-implicit Euler)
  pb.vx += g.x * dt;
  pb.vy += g.y * dt;
  pb.vz += g.z * dt;

  pos.x += pb.vx * dt;
  pos.y += pb.vy * dt;
  pos.z += pb.vz * dt;

      // Basic floor clamp to prevent infinite descent (y >= -100) for test stability
      if (pos.y < -100) pos.y = -100;
    }
  }
}
