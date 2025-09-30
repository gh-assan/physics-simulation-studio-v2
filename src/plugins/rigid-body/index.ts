import { System } from "@core/System";
import { World as ECSWorld } from "@core/World";
import { World as RapierWorld } from "@dimforge/rapier3d-compat"; // transitional: only used by legacy register signature
import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { IParameterSchema } from "@interfaces/IParameterSchema";
import { IPhysicsEngine } from "@interfaces/IPhysicsEngine";
import { ISimulationPlugin } from "@interfaces/ISimulationPlugin";
import { IStudio } from "@interfaces/IStudio";
import { ensureGroundPlane, maintainGround } from "./improvements/ground";
import { rigidBodyParameterSchema } from "./parameterSchema";
import { PhysicsQueryAdapter } from "./physics/PhysicsQueryAdapter";
import { RigidBodyCreationService } from "./RigidBodyCreationService";
import { RigidBodyRenderer } from "./RigidBodyRenderer";
import { __setRigidBodySceneBuilderContext, RigidBodySceneBuilder } from "./RigidBodySceneBuilder";
import { ForceApplicationSystem } from "./systems/ForceApplicationSystem";
import { InputSystem } from "./systems/InputSystem";
import { MetricsSamplerSystem } from "./systems/MetricsSamplerSystem";
import { PhysicsSystem } from "./systems/PhysicsSystem";
import { RigidBodyDebugSystem } from "./systems/RigidBodyDebugSystem";
import { VelocityVectorRenderer } from "./VelocityVectorRenderer";

export class RigidBodyPlugin implements ISimulationPlugin {
  private systems: System[] = [];
  private creationService: IEntityCreationService;
  private adapter: PhysicsQueryAdapter | undefined;
  private sceneBuilder: RigidBodySceneBuilder | undefined;
  constructor(
    private physicsEngine: IPhysicsEngine,
    private ecsWorld: ECSWorld
  ) {
    // Systems are now lazily created during register() when the true event bus is available.
    // This avoids constructing systems with invalid placeholder dependencies.
    this.creationService = new RigidBodyCreationService(physicsEngine);
  }

  getName(): string {
    return "Rigid Body Plugin";
  }

  register(rapierWorld: RapierWorld, context: IStudio): void {
    // Legacy path retained temporarily; internally delegate to unified setup
    this.__internalSetup({
      world: context.world as any,
      eventBus: (context as any).eventBus,
      logger: context.logger,
      studio: context,
      graphics: (context as any).graphics,
      renderOrchestrator: (context as any).renderOrchestrator,
      ui: (context as any).ui,
    });
  }

  /**
   * New Task24 service-bag based registration path (preferred).
   * Consumes engine-agnostic CoreServiceBag and performs identical setup without
   * relying on concrete Rapier world types.
   */
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore -- interface extension incremental (registerWithServices not yet on ISimulationPlugin)
  public registerWithServices(bag: CoreServiceBag): void {
    this.__internalSetup({
      world: bag.world as any,
      eventBus: bag.studio?.eventBus || (bag as any).eventBus,
      logger: bag.logger,
      studio: bag.studio,
      graphics: (bag.renderingHost as any) || (bag.studio as any)?.graphics,
      renderOrchestrator: (bag.studio as any)?.renderOrchestrator,
      ui: (bag.studio as any)?.ui,
    });
  }

  /** Unified internal setup used by both legacy register() and new registerWithServices(). */
  private __internalSetup(deps: {
    world: any;
    eventBus: any;
    logger: { info?: (...a: any[]) => void; warn?: (...a: any[]) => void; error?: (...a: any[]) => void };
    studio: any;
    graphics: any;
    renderOrchestrator: any;
    ui: any;
  }): void {
    // Lazy create adapter at registration time so PhysicsSystem can both populate and consume it.
    this.adapter = new PhysicsQueryAdapter();
    // Construct systems in explicit order: force application -> physics -> debug -> metrics -> input
    this.systems = [
      new ForceApplicationSystem(deps.world as any, deps.eventBus as any),
      new PhysicsSystem(this.physicsEngine, deps.world, this.adapter, deps.eventBus as any),
      new RigidBodyDebugSystem(deps.world as any, deps.eventBus as any),
      new MetricsSamplerSystem(deps.world as any, deps.eventBus as any),
      new InputSystem(deps.world as any, deps.eventBus as any),
    ];
    for (const system of this.systems) deps.world.addSystem(system);

    // Task 17: Ensure ground plane exists (idempotent)
    maintainGround(deps.world as any, this.physicsEngine);

    // Register plugin-owned renderers with the studio's render orchestrator (architecture: visualization lives with plugin)
    try {
      const rbRenderer = new RigidBodyRenderer(deps.graphics as any, deps.world as any);
      deps.renderOrchestrator?.registerRenderer(rbRenderer);
      deps.logger.info?.("RigidBodyPlugin: RigidBodyRenderer registered via plugin.");
    } catch {
      /* swallow renderer registration issues (e.g., headless test env) */
    }

    // Register velocity vector renderer (moved out of Studio to avoid plugin-layer import in core/studio)
    try {
      const velocityRenderer = new VelocityVectorRenderer(deps.graphics as any, deps.world as any);
      deps.renderOrchestrator?.registerRenderer(velocityRenderer);
      deps.logger.info?.("RigidBodyPlugin: VelocityVectorRenderer registered via plugin.");
    } catch {
      /* swallow velocity renderer issues */
    }

    // Bind scene builder context lazily here (ensures UI/world/graphics available)
    try {
      __setRigidBodySceneBuilderContext({
        ui: deps.ui,
        world: deps.world,
        graphics: deps.graphics,
        physicsEngine: this.physicsEngine,
      });
    } catch {
      /* ignore context binding errors */
    }
  }

  getSystems(): System[] {
    return this.systems;
  }

  getParameterSchema(): IParameterSchema | null {
    return rigidBodyParameterSchema as IParameterSchema;
  }

  getEntityCreationService(): IEntityCreationService | null {
    return this.creationService;
  }

  // Task 18: expose scene builder lazily so PluginRegistry can auto-select it.
  getSceneBuilder(): RigidBodySceneBuilder | undefined {
    if (!this.sceneBuilder) this.sceneBuilder = new RigidBodySceneBuilder();
    return this.sceneBuilder;
  }
}
