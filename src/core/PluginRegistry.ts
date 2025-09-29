import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { ISceneBuilder } from "@interfaces/ISceneBuilder";
import { ISimulationPlugin } from "@interfaces/ISimulationPlugin";
import { IStudio } from "@interfaces/IStudio";

export class PluginRegistry {
  private plugins: ISimulationPlugin[] = [];
  private studio: IStudio;
  private physicsWorld: unknown; // retained during transition – will be removed once plugins fully migrated
  private creationServices: IEntityCreationService[] = [];
  private ready = false;
  private sceneBuilder: ISceneBuilder | undefined;
  private serviceBag: CoreServiceBag | null = null;

  constructor(studio: IStudio, physicsWorld: unknown) {
    this.studio = studio;
    this.physicsWorld = physicsWorld;
  }

  /**
   * Build (or return cached) core service bag. Transitional implementation:
   * - renderingHost left undefined until RenderingHost extraction lands
   * - physicsEngine accessed via (studio as any).physics (opaque)
   */
  private getServiceBag(): CoreServiceBag {
    if (this.serviceBag) return this.serviceBag;
    const physicsEngine = (this.studio as any).physics; // optional
    // NOTE: eventBus not yet formalized; left undefined.
    this.serviceBag = {
      logger: this.studio.logger,
      world: (this.studio as any).world,
      renderingHost: undefined, // TODO: provide once RenderingHost introduced
      physicsEngine,
      runtimeLoops: [], // populated later (future task)
      controlPanelProviders: [], // populated by plugins exposing provider capability
      studio: this.studio,
    };
    return this.serviceBag;
  }

  public registerPlugin(plugin: ISimulationPlugin): void {
    this.plugins.push(plugin);
    // Prefer new capability-based registration if available
    const bag = this.getServiceBag();
    if (typeof (plugin as any).registerWithServices === "function") {
      try {
        (plugin as any).registerWithServices(bag);
      } catch (e) {
        const pluginName = plugin.getName?.() ?? "unknown plugin";
        this.studio.logger.warn?.(`PluginRegistry: plugin.registerWithServices threw for ${pluginName}`, e);
      }
    } else {
      // Fallback to legacy signature (world, studio)
      try {
        (plugin as any).register?.(this.physicsWorld, this.studio);
      } catch (e) {
        const pluginName = plugin.getName?.() ?? "unknown plugin";
        this.studio.logger.warn?.(`PluginRegistry: plugin.register threw for ${pluginName}`, e);
      }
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
      factoryWithServices?: (bag: CoreServiceBag) => ISimulationPlugin; // new optional path
    }>
  ): void {
    if (this.ready) {
      this.studio.logger.warn?.("PluginRegistry: registerGenerated called after readiness established; ignoring");
      return;
    }
    const bag = this.getServiceBag();
    for (const d of descriptors) {
      try {
        const instance = d.factoryWithServices ? d.factoryWithServices(bag) : d.factory({ physicsEngine: bag.physicsEngine, world: bag.world, studio: this.studio });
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
