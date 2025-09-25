import { ISimulationPlugin } from '../interfaces/ISimulationPlugin';
import { IStudio } from '../interfaces/IStudio';
import { World } from '@dimforge/rapier3d-compat';
import { IEntityCreationService } from '@interfaces/IEntityCreationService';

export class PluginRegistry {
  private plugins: ISimulationPlugin[] = [];
  private studio: IStudio;
  private physicsWorld: World;
  private creationServices: IEntityCreationService[] = [];
  private ready = false;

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

  // loadFromManifest removed.
}
