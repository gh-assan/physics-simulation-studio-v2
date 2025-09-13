import { Pane } from 'tweakpane';
import { IUIManager } from '../interfaces/IUIManager';
import { Entity } from './Entity';
import { Position } from '@plugins/rigid-body/components/Position';
import { Rotation } from '@plugins/rigid-body/components/Rotation';
import { PhysicsBody } from '@plugins/rigid-body/components/PhysicsBody';
import { World } from './World';

export class UIManager implements IUIManager {
  private pane: Pane;
  private pluginFolder: any;
  private settingsFolder: any;
  private simulationFolder: any;
  private physicsFolder: any;
  private demoFolder: any;

  constructor() {
    this.pane = new Pane();
    this.setupInitialUI();
  }

  private setupInitialUI(): void {
    // Create main UI sections
    this.pluginFolder = this.pane.addFolder({ title: 'Plugin Selection' });
    this.settingsFolder = this.pane.addFolder({ title: 'Application Settings' });
    this.simulationFolder = this.pane.addFolder({ title: 'Simulation Controls' });
    this.physicsFolder = this.pane.addFolder({ title: 'Physics Settings' });
    this.demoFolder = this.pane.addFolder({ title: 'Demo Scenes' });
  }

  public getPane(): Pane {
    return this.pane;
  }

  public setupPluginSelection(plugins: Array<{getName(): string}>, onPluginChange: (pluginName: string) => void): void {
    if (plugins.length === 0) return;

    // Create dropdown options from plugin names
    const pluginOptions: {[key: string]: string} = {};
    plugins.forEach(plugin => {
      const name = plugin.getName();
      pluginOptions[name] = name;
    });

    // Create the dropdown
    const pluginSelection = { activePlugin: plugins[0].getName() };
    this.pluginFolder.addBinding(pluginSelection, 'activePlugin', {
      label: 'Active Plugin',
      options: pluginOptions,
    }).on('change', (ev: any) => {
      onPluginChange(ev.value);
    });
  }

  public setupApplicationSettings(settings: {theme: string, backgroundColor: string}, onSettingsChange: (settings: any) => void): void {
    // Theme selection
    this.settingsFolder.addBinding(settings, 'theme', {
      label: 'Theme',
      options: {
        Light: 'light',
        Dark: 'dark',
      },
    }).on('change', (ev: any) => {
      onSettingsChange({ ...settings, theme: ev.value });
    });

    // Background color
    this.settingsFolder.addBinding(settings, 'backgroundColor', {
      label: 'Background Color',
    }).on('change', (ev: any) => {
      onSettingsChange({ ...settings, backgroundColor: ev.value });
    });
  }

  // Simple programmatic API (Phase 9 incremental) for spawning physics-enabled entities.
  // UI bindings/folders for interactive spawning will be added in subsequent steps.
  public createPhysicsObject(params: {
    shape: 'cube' | 'sphere' | 'cylinder';
    size?: any;
    mass: number;
    friction: number;
    restitution: number;
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; z: number; w: number };
    world: World;
  }): Entity {
    const entity = new Entity();
    entity.addComponent(new Position(params.position.x, params.position.y, params.position.z));
    entity.addComponent(new Rotation(params.rotation.x, params.rotation.y, params.rotation.z, params.rotation.w));
    entity.addComponent(new PhysicsBody(params.mass, params.friction, params.restitution));
    params.world.addEntity(entity);
    return entity;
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
    };

    // Play/Pause toggle
    this.simulationFolder
      .addBinding(state, 'paused', { label: 'Paused' })
      .on('change', (ev: any) => {
        if (ev.value) {
          api.pause();
        } else {
          api.resume();
        }
        state.paused = api.isPaused();
      });

    // Time scale slider (0.1x to 4x)
    this.simulationFolder
      .addBinding(state, 'timeScale', { label: 'Time Scale', min: 0.1, max: 4, step: 0.1 })
      .on('change', (ev: any) => {
        api.setTimeScale(ev.value);
        state.timeScale = api.getTimeScale();
      });

    // Single step button
    this.simulationFolder
      .addButton({ title: 'Step Once' })
      .on('click', () => {
        api.stepOnce();
      });

    if (api.resetScene) {
      this.simulationFolder
        .addButton({ title: 'Reset Scene' })
        .on('click', () => api.resetScene && api.resetScene());
    }
  }

  public setupPhysicsSettings(api: {
    getGravity(): { x:number;y:number;z:number };
    setGravity(g: { x:number;y:number;z:number }): void;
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

    this.physicsFolder.addBinding(state, 'gx', { label: 'Gravity X', min: -50, max: 50, step: 0.1 }).on('change', updateGravity);
    this.physicsFolder.addBinding(state, 'gy', { label: 'Gravity Y', min: -50, max: 50, step: 0.1 }).on('change', updateGravity);
    this.physicsFolder.addBinding(state, 'gz', { label: 'Gravity Z', min: -50, max: 50, step: 0.1 }).on('change', updateGravity);

    this.physicsFolder.addBinding(state, 'timestep', { label: 'Timestep (s)', min: 1/240, max: 1/30, step: 0.0001 }).on('change', (ev: any) => {
      api.setTimestep(ev.value);
    });
  }

  public setupDemoScenes(api: { buildTower(params: { rows:number; blocksPerRow:number; spacing:number; jitter?: number }): void }): void {
    if (!this.demoFolder) return;
    const state = { rows: 5, blocksPerRow: 5, spacing: 1.2, jitter: 0.05 };
    this.demoFolder.addBinding(state, 'rows', { min:1, max:50, step:1 });
    this.demoFolder.addBinding(state, 'blocksPerRow', { min:1, max:50, step:1 });
    this.demoFolder.addBinding(state, 'spacing', { min:0.5, max:5, step:0.1 });
    this.demoFolder.addBinding(state, 'jitter', { min:0, max:1, step:0.01 });
    this.demoFolder.addButton({ title: 'Build Tower' }).on('click', () => {
      api.buildTower({ ...state });
    });
  }
}
