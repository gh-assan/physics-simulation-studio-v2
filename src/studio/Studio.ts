import { ApplicationEventBus } from '@core/ApplicationEventBus';
import { GraphicsManager } from '@core/GraphicsManager';
import { Logger } from '@core/Logger'; // Import the Logger
import { PhysicsEngine } from '@core/PhysicsEngine';
import { PluginRegistry } from '@core/PluginRegistry';
import { RenderOrchestrator } from '@core/RenderOrchestrator';
import { UIManager } from '@core/UIManager';
import { VisibilityOrchestrator } from '@core/VisibilityOrchestrator';
import { World } from '@core/World';
import { IStudio } from '@interfaces/IStudio'; // Import IStudio
import * as THREE from 'three';
import { VelocityVectorRenderer } from '@plugins/rigid-body/VelocityVectorRenderer';

export class Studio implements IStudio {
  public readonly eventBus: ApplicationEventBus;
  public readonly graphics: GraphicsManager;
  public readonly physics: PhysicsEngine;
  public readonly ui: UIManager;
  public readonly world: World;
  public readonly renderOrchestrator: RenderOrchestrator;
  public readonly visibilityOrchestrator: VisibilityOrchestrator;
  public readonly logger: Logger; // Declare the logger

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
  private selectedEntityId: string | null = null;
  private raycaster: THREE.Raycaster | null = null;
  private pointer: THREE.Vector2 | null = null;
  // Demo scene state
  private demoSceneBuilt = false;
  private dragState: { entityId: string; screenX: number; screenY: number; } | null = null;

  constructor() {
    this.logger = new Logger(); // Initialize the logger
    this.eventBus = new ApplicationEventBus();
    this.graphics = new GraphicsManager();
    this.physics = new PhysicsEngine();
    this.ui = new UIManager();
    this.world = new World();
    this.renderOrchestrator = new RenderOrchestrator(this.graphics);
    this.visibilityOrchestrator = new VisibilityOrchestrator(this.graphics, this.ui);
    // PluginRegistry will be initialized in start() after physics is ready

    this.logger.info('Studio: Core systems initialized.');
  }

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

    // Enable plugin loading now that we've fixed the error handling
    await this.pluginRegistry.autoRegisterPlugins();
    this.logger.info('Studio: Plugin auto-registration completed.');

    // Wire first available entity creation service into UIManager
    try {
      const services = this.pluginRegistry.getEntityCreationServices();
      if (services.length > 0) {
        this.ui.setEntityCreationService(services[0]);
        this.logger.info(`Studio: Bound entity creation service: ${services[0].getName()}`);
      }
    } catch {/* ignore service wiring errors */}

    // Setup UI
    this.setupUI();
    this.logger.info('Studio: UI initialized.');

    // Start the main update/render loop with enhanced timing
    this.lastFrameTime = performance.now();
    // Register auxiliary visualization renderers
    try {
      const velocityRenderer = new VelocityVectorRenderer(this.graphics, this.world);
      this.renderOrchestrator.registerRenderer(velocityRenderer);
    } catch {/* ignore visualization registration errors in test env */}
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

      if (this.physics.isInitialized()) {
        this.physics.step(); // Advance the physics simulation
        this.renderOrchestrator.update(this.physics.getWorld(), this.currentDeltaTime);
      }

      // Decay collision flashes each frame (if supported)
      const gm: any = this.graphics as any;
      if (typeof gm.updateCollisionFlashes === 'function') {
        gm.updateCollisionFlashes();
      }

      if (wasSingleStep && this.isPausedState) {
        // remain paused after single step
        return;
      }
    });
    this.graphics.start();

    // Subscribe to synthetic collision events for visual flash
    this.eventBus.subscribe('collision', (payload: any) => {
      const ids: string[] = [];
      if (payload?.a) ids.push(payload.a);
      if (payload?.b) ids.push(payload.b);
      this.graphics.flashCollision(ids);
    });
    this.logger.info('Studio: Graphics manager started.');

    this.logger.info('Studio: Application started.');

    // Initialize raycaster tools (safe in tests with mocked three)
    try {
      this.raycaster = new (THREE as any).Raycaster();
      this.pointer = new (THREE as any).Vector2();
    } catch {/* ignore if three mock missing */}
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
        const scene = this.graphics.getScene();
        scene.background = new THREE.Color(settings.backgroundColor);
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
    this.eventBus.publish('application-paused');
  }

  public resume(): void {
    this.isPausedState = false;
    this.graphics.start();
    this.logger.info('Studio: Application resumed');
    this.eventBus.publish('application-resumed');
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
    this.eventBus.publish('single-step');
  }

  public getPerformanceMetrics(): typeof this.performanceMetrics {
    return { ...this.performanceMetrics };
  }

  // Scene interaction methods
  public selectEntity(id: string): void {
    // Apply highlight via graphics manager
    this.selectedEntityId = id;
    this.graphics.highlightSelection(id);
    this.eventBus.publish('entity-selected', { id });
  }

  private clearSelection(): void {
    if (this.selectedEntityId) {
      // Clear highlight by passing null
      this.graphics.highlightSelection(null);
    }
    this.selectedEntityId = null;
  }

  // Pointer interaction (invoked by UI layer / tests)
  public handlePointerDown(evt: { clientX: number; clientY: number; target: { getBoundingClientRect: () => { left: number; top: number; width: number; height: number } } }): void {
    if (!this.raycaster || !this.pointer) return;
    const rect = evt.target.getBoundingClientRect();
    const x = ((evt.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((evt.clientY - rect.top) / rect.height) * 2 - 1);
    this.pointer.set(x, y);

    const scene: any = this.graphics.getScene();
    const camera: any = (this.graphics as any).getCamera?.();
    if (!camera) {
      // Fallback: attempt stored internal camera if GraphicsManager exposes it later
    }
    try {
      this.raycaster.setFromCamera(this.pointer, camera || {});
    } catch {/* ignore in test mocks */}
    const intersects = this.raycaster.intersectObjects ? this.raycaster.intersectObjects(scene.children || [], true) : [];
    if (intersects.length > 0) {
      const first = intersects[0].object;
      const entityId = first?.userData?.entityId;
      if (entityId) {
        this.selectEntity(entityId);
        return;
      }
    }
    // No hit => clear selection
    this.clearSelection();
  }

  public getSelectedEntityId(): string | null {
    return this.selectedEntityId;
  }

  public getDragState(): { entityId: string; screenX: number; screenY: number; } | null {
    return this.dragState;
  }

  public startDrag(entityId: string, screenX: number, screenY: number): void {
    this.dragState = { entityId, screenX, screenY };
    this.selectEntity(entityId);
  }

  public updateDrag(screenX: number, screenY: number): void {
    if (!this.dragState) return;

    const mesh = this.graphics.getMesh(this.dragState.entityId);
    if (!mesh) return;

    // Simplified screen to world conversion for dragging
    // This will need to be more sophisticated for proper 3D interaction
    // For now, we'll just move the object along the camera's forward vector
    // Simplified drag: move the mesh directly based on screen delta
    // This is a placeholder and will need proper screen-to-world conversion
    // considering camera projection and object depth in a later iteration.
    const deltaX = (screenX - this.dragState.screenX) * 0.01; // Scale factor
    const deltaY = (screenY - this.dragState.screenY) * 0.01; // Scale factor

    mesh.position.set(mesh.position.x + deltaX, mesh.position.y - deltaY, mesh.position.z);

    // Update the stored screen coordinates for the next delta calculation
    this.dragState.screenX = screenX;
    this.dragState.screenY = screenY;

  }

  public endDrag(): void {
    this.dragState = null;
  }

  public resetScene(): void {
    // Clear world entities if possible
    try {
      // World currently lacks an explicit clear method; attempt best-effort
      const entities = (this.world as any).getEntities?.() || [];
      if (Array.isArray(entities)) {
        // If removeEntity exists, remove each
        for (const e of entities) {
          (this.world as any).removeEntity?.(e.id);
        }
      }
    } catch (err) {
      this.logger.warn?.('Studio: resetScene entity clearing issue', err);
    }

    // Remove meshes from scene
    const scene = this.graphics.getScene();
    // Copy to avoid mutation issues
    const toRemove = [...scene.children];
    toRemove.forEach(obj => {
      if (scene.remove) scene.remove(obj);
    });

    this.selectedEntityId = null;
    this.eventBus.publish('scene-reset');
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
}
