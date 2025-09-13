import { ApplicationEventBus } from '@core/ApplicationEventBus';
import { GraphicsManager } from '@core/GraphicsManager';
import { PhysicsEngine } from '@core/PhysicsEngine';
import { UIManager } from '@core/UIManager';
import { World } from '@core/World';
import { RenderOrchestrator } from '@core/RenderOrchestrator';
import { VisibilityOrchestrator } from '@core/VisibilityOrchestrator';
import { PluginRegistry } from '@core/PluginRegistry';
import { Logger } from '@core/Logger'; // Import the Logger
import { IStudio } from '@interfaces/IStudio'; // Import IStudio
import * as THREE from 'three';

export class Studio implements IStudio {
  public readonly eventBus: ApplicationEventBus;
  public readonly graphics: GraphicsManager;
  public readonly physics: PhysicsEngine;
  public readonly ui: UIManager;
  public readonly world: World;
  public readonly renderOrchestrator: RenderOrchestrator;
  public readonly visibilityOrchestrator: VisibilityOrchestrator;
  public readonly pluginRegistry: PluginRegistry;
  public readonly logger: Logger; // Declare the logger

  // Application loop state
  private isPausedState = false;
  private lastFrameTime = 0;
  private currentDeltaTime: number = 1/60; // Default to 60 FPS initially
  private performanceMetrics = {
    fps: 60,
    frameTime: 1/60,
    totalFrames: 0,
    fpsHistory: [] as number[],
  };

  constructor() {
    this.logger = new Logger(); // Initialize the logger
    this.eventBus = new ApplicationEventBus();
    this.graphics = new GraphicsManager();
    this.physics = new PhysicsEngine();
    this.ui = new UIManager();
    this.world = new World();
    this.renderOrchestrator = new RenderOrchestrator(this.graphics);
    this.visibilityOrchestrator = new VisibilityOrchestrator(this.graphics, this.ui);
    this.pluginRegistry = new PluginRegistry(this, this.physics.getWorld());

    this.logger.info('Studio: Core systems initialized.');
  }

  async start(): Promise<void> {
    this.logger.info('Studio: Application starting...');

    // Auto-register plugins
    await this.pluginRegistry.autoRegisterPlugins();
    this.logger.info('Studio: Plugins auto-registered.');

    // Setup UI
    this.setupUI();
    this.logger.info('Studio: UI initialized.');

    // Start the main update/render loop with enhanced timing
    this.lastFrameTime = performance.now();
    this.graphics.addRenderCallback((deltaTime) => {
      if (!this.isPausedState) {
        // Calculate proper delta time
        const currentTime = performance.now();
        this.currentDeltaTime = (currentTime - this.lastFrameTime) / 1000; // Convert to seconds
        this.lastFrameTime = currentTime;

        // Update performance metrics
        this.updatePerformanceMetrics(this.currentDeltaTime);

        // Update the render orchestrator with proper delta time
        this.renderOrchestrator.update(this.physics.getWorld(), this.currentDeltaTime);
      }
    });
    this.graphics.start();
    this.logger.info('Studio: Graphics manager started.');

    this.logger.info('Studio: Application started.');
  }

  private setupUI(): void {
    // Setup plugin selection dropdown
    const plugins = this.pluginRegistry.getPlugins();
    this.ui.setupPluginSelection(plugins, (pluginName: string) => {
      this.logger.info(`Studio: Plugin changed to ${pluginName}`);
      // TODO: Implement plugin switching logic
      this.eventBus.publish('plugin-changed', { pluginName });
    });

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

  public getPerformanceMetrics(): typeof this.performanceMetrics {
    return { ...this.performanceMetrics };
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
