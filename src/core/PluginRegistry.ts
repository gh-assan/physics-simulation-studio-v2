import { ISimulationPlugin } from '../interfaces/ISimulationPlugin';
import { IStudio } from '../interfaces/IStudio';
import { World } from '@dimforge/rapier3d-compat';
import { IEntityCreationService } from '@interfaces/IEntityCreationService';
import { ISceneBuilder } from '@interfaces/ISceneBuilder';

export class PluginRegistry {
  private plugins: ISimulationPlugin[] = [];
  private studio: IStudio;
  private physicsWorld: World;
  private creationServices: IEntityCreationService[] = [];
  private ready = false;
  private activePlugin: ISimulationPlugin | null = null;

  constructor(studio: IStudio, physicsWorld: World) {
    this.studio = studio;
    this.physicsWorld = physicsWorld;
  }

  public registerPlugin(plugin: ISimulationPlugin): void {
    this.plugins.push(plugin);
    plugin.register(this.physicsWorld, this.studio); // Register the plugin with the world and studio
    if (typeof plugin.getEntityCreationService === 'function') {
      const svc = plugin.getEntityCreationService();
      if (svc) this.creationServices.push(svc);
    }
  }

  public getPlugins(): ISimulationPlugin[] {
    return this.plugins;
  }

  /** Return all registered entity creation services */
  public getEntityCreationServices(): IEntityCreationService[] {
    return this.creationServices;
  }

  // autoRegisterPlugins removed (Task 14) – static registration only.

  /** Register plugins using statically generated descriptors (Task 14). */
  public registerGenerated(descriptors: Array<{ id: string; displayName: string; exportName: string; factory: (deps: any) => ISimulationPlugin; }>): void {
    if (this.ready) {
      this.studio.logger.warn?.('PluginRegistry: registerGenerated called after readiness established; ignoring');
      return;
    }
    for (const d of descriptors) {
      try {
        const physicsEngine = (this.studio as any).physics;
        const ecsWorld = (this.studio as any).world;
        const instance = d.factory({ physicsEngine, world: ecsWorld, studio: this.studio });
        this.registerPlugin(instance);
      } catch (e) {
        throw new Error(`Failed to register generated plugin '${d.id}': ${(e as Error).message}`);
      }
    }
    this.ready = true;
  }

  /** Return whether static/dynamic registration has completed */
  public isReady(): boolean { return this.ready; }

  /** Set the active plugin by name, or null to clear */
  public setActivePlugin(pluginName: string | null): void {
    if (pluginName === null) {
      this.activePlugin = null;
      return;
    }
    const plugin = this.plugins.find(p => p.getName() === pluginName);
    if (!plugin) {
      throw new Error(`Plugin "${pluginName}" not found in registry`);
    }
    this.activePlugin = plugin;
  }

  /** Get the currently active plugin */
  public getActivePlugin(): ISimulationPlugin | null {
    return this.activePlugin;
  }

  /** Get list of all registered plugin names */
  public getPluginNames(): string[] {
    return this.plugins.map(p => p.getName());
  }

  /** Check if the active plugin supports scene building */
  public canActivePluginBuildScenes(): boolean {
    return this.activePlugin !== null && this.isSceneBuilder(this.activePlugin);
  }

  /** Get the active plugin as a scene builder, or null if not supported */
  public getActiveSceneBuilder(): ISceneBuilder | null {
    if (this.activePlugin && this.isSceneBuilder(this.activePlugin)) {
      return this.activePlugin as ISceneBuilder;
    }
    return null;
  }

  /** Type guard to check if a plugin implements ISceneBuilder */
  private isSceneBuilder(plugin: ISimulationPlugin): plugin is ISceneBuilder {
    return typeof (plugin as any).canBuildScene === 'function' &&
           typeof (plugin as any).buildScene === 'function';
  }

  // loadFromManifest removed.
}
