import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { ISceneBuilder } from "../interfaces/ISceneBuilder";
import { ISimulationPlugin } from "../interfaces/ISimulationPlugin";
import { IStudio } from "../interfaces/IStudio";

export class PluginRegistry {
  private plugins: ISimulationPlugin[] = [];
  private studio: IStudio;
  private physicsWorld: unknown; // generalized to decouple from Rapier type
  private creationServices: IEntityCreationService[] = [];
  private ready = false;
  private sceneBuilder: ISceneBuilder | undefined;

  constructor(studio: IStudio, physicsWorld: unknown) {
    this.studio = studio;
    this.physicsWorld = physicsWorld;
  }

  public registerPlugin(plugin: ISimulationPlugin): void {
    this.plugins.push(plugin);
    try {
      // Pass through underlying physics world handle (plugin responsible for narrowing)
      (plugin as any).register?.(this.physicsWorld, this.studio);
    } catch (e) {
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

  public getEntityCreationServices(): IEntityCreationService[] {
    return this.creationServices;
  }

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

  public isReady(): boolean {
    return this.ready;
  }

  public getActiveSceneBuilder(): ISceneBuilder | undefined {
    return this.sceneBuilder;
  }
}
