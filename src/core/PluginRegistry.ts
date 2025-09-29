import { World } from "@dimforge/rapier3d-compat";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { ISceneBuilder } from "../interfaces/ISceneBuilder";
import { ISimulationPlugin } from "../interfaces/ISimulationPlugin";
import { IStudio } from "../interfaces/IStudio";

export class PluginRegistry {
  private plugins: ISimulationPlugin[] = [];
  private studio: IStudio;
  private physicsWorld: World;
  private creationServices: IEntityCreationService[] = [];
  private ready = false;
  private sceneBuilder: ISceneBuilder | undefined;

  constructor(studio: IStudio, physicsWorld: World) {
    this.studio = studio;
    this.physicsWorld = physicsWorld;
  }

  public registerPlugin(plugin: ISimulationPlugin): void {
    this.plugins.push(plugin);
    try {
      plugin.register(this.physicsWorld, this.studio); // Register the plugin with the world and studio
    } catch (e) {
      // Log but continue attempting to harvest capabilities (entity creation, scene builder)
      const pluginName = plugin.getName?.() ?? "unknown plugin";
      this.studio.logger.warn?.(`PluginRegistry: plugin.register threw for ${pluginName}`, e);
    }
    try {
      if (typeof plugin.getEntityCreationService === "function") {
        const svc = plugin.getEntityCreationService();
        if (svc) this.creationServices.push(svc);
      }
    } catch (e) {
      this.studio.logger.warn?.(`PluginRegistry: failed to obtain entity creation service for ${plugin.getName?.()}`, e);
    }
    // Scene builder resolution: auto-select first available
    if (!this.sceneBuilder && typeof (plugin as any).getSceneBuilder === "function") {
      try {
        const builder = (plugin as any).getSceneBuilder();
        if (builder && typeof builder.canBuildScene === "function") {
          this.sceneBuilder = builder as ISceneBuilder;
        }
      } catch (e) {
        this.studio.logger.warn?.("PluginRegistry: error obtaining scene builder", e);
      }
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
  public registerGenerated(
    descriptors: Array<{
      id: string;
      displayName: string;
      exportName: string;
      factory: (deps: any) => ISimulationPlugin;
    }>
  ): void {
    if (this.ready) {
      this.studio.logger.warn?.("PluginRegistry: registerGenerated called after readiness established; ignoring");
      return;
    }
    for (const d of descriptors) {
      try {
        const physicsEngine = (this.studio as any).physics;
        const ecsWorld = (this.studio as any).world;
        const instance = d.factory({
          physicsEngine,
          world: ecsWorld,
          studio: this.studio,
        });
        this.registerPlugin(instance);
      } catch (e) {
        throw new Error(`Failed to register generated plugin '${d.id}': ${(e as Error).message}`);
      }
    }
    this.ready = true;
  }

  /** Return whether static/dynamic registration has completed */
  public isReady(): boolean {
    return this.ready;
  }

  /** Return the active scene builder if any (Task 18). */
  public getActiveSceneBuilder(): ISceneBuilder | undefined {
    return this.sceneBuilder;
  }

  // loadFromManifest removed.
}
