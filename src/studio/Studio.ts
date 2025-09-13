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

    // Start the main update/render loop
    this.graphics.addRenderCallback((deltaTime) => {
      this.renderOrchestrator.update(this.physics.getWorld(), deltaTime);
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
}
