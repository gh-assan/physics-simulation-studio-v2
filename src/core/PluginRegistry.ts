import { RenderingHost } from "@core/RenderingHost";
import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { ISceneBuilder } from "@interfaces/ISceneBuilder";
import { ISimulationPlugin } from "@interfaces/ISimulationPlugin";
import { IStudio } from "@interfaces/IStudio";

export class PluginRegistry {
  private plugins: ISimulationPlugin[] = [];
  private studio: IStudio;
  private physicsWorld: unknown | null; // retained during transition – will be removed once plugins fully migrated
  private creationServices: IEntityCreationService[] = [];
  private ready = false;
  private sceneBuilder: ISceneBuilder | undefined;
  private serviceBag: CoreServiceBag | null = null;

  constructor(studio: IStudio, physicsWorld: unknown | null) {
    this.studio = studio;
    this.physicsWorld = physicsWorld;
  }

  /**
   * Build (or return cached) core service bag. Transitional implementation:
   * - renderingContext populated from GraphicsManager (Phase 4.2)
   * - renderingHost kept for backward compatibility (deprecated)
   * - physicsEngine accessed via (studio as any).physics (opaque)
   */
  private getServiceBag(): CoreServiceBag {
    if (this.serviceBag) return this.serviceBag;
    const physicsEngine = (this.studio as any).physics; // optional

    // Phase 4.2: Get RenderingContext from GraphicsManager (if in service mode)
    let renderingContext;
    try {
      const graphics = (this.studio as any).graphics;
      if (graphics && typeof graphics.getRenderingContext === "function") {
        renderingContext = graphics.getRenderingContext();
      }
    } catch (e) {
      this.studio.logger.warn?.("PluginRegistry: failed to get RenderingContext (non-fatal)", e);
    }

    // NOTE: eventBus not yet formalized; left undefined.
    // Lazy create minimal rendering host wrapper (non-invasive: underlying graphics remains primary orchestrator)
    let renderingHost;
    try {
      const graphics = (this.studio as any).graphics;
      if (graphics?.getScene && graphics?.getCamera) {
        renderingHost = new RenderingHost(graphics);
      }
    } catch (e) {
      this.studio.logger.warn?.("PluginRegistry: failed to create RenderingHost (non-fatal)", e);
    }
    this.serviceBag = {
      logger: this.studio.logger,
      world: (this.studio as any).world,
      renderingContext, // Phase 4.2: New primary rendering API
      renderingHost, // Deprecated but still present
      physicsEngine,
      runtimeLoops: [],
      controlPanelProviders: [],
      studio: this.studio,
      scheduler: (this.studio as any).getRuntimeScheduler?.(),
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

  public setActiveSceneBuilder(builder: ISceneBuilder | undefined): void {
    this.sceneBuilder = builder;
  }
}
