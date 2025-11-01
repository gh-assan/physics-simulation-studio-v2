import { System } from "@core/System";
import { World as ECSWorld } from "@core/World";
import { World as RapierWorld } from "@dimforge/rapier3d-compat"; // transitional: only used by legacy register signature
import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { IParameterSchema } from "@interfaces/IParameterSchema";
import { IPhysicsEngine } from "@interfaces/IPhysicsEngine";
import { ISimulationPlugin } from "@interfaces/ISimulationPlugin";
import { IStudio } from "@interfaces/IStudio";
import { maintainGround } from "./improvements/ground";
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
  private eventBusRef: { publish?: (e: string, p: any) => void } | undefined; // stored for config change events
  // Optional control panel provider (Task24 incremental UI decoupling)
  private controlPanelProviderInitialized = false;
  private controlPanelProvider: import("@interfaces/IControlPanelProvider").IControlPanelProvider | undefined;
  private logger: { info?: (...a: any[]) => void; warn?: (...a: any[]) => void } = {};
  // Physics runtime loop (Task25) – registered with RuntimeScheduler when service bag provides scheduler access
  private physicsRuntimeLoopRegistered = false;
  // Renderer references for cleanup (Phase 5.6)
  private rigidBodyRenderer: RigidBodyRenderer | undefined;
  private velocityRenderer: VelocityVectorRenderer | undefined;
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
    // Legacy path: get RenderingContext from GraphicsManager
    const graphics = (context as any).graphics;
    const renderingContext = graphics?.getRenderingContext?.() || graphics;

    this.__internalSetup({
      world: context.world as any,
      eventBus: (context as any).eventBus,
      logger: context.logger,
      studio: context,
      renderingContext,
      renderOrchestrator: (context as any).renderOrchestrator,
      ui: (context as any).ui,
    });
  }

  /**
   * New Task24 service-bag based registration path (preferred).
   * Consumes engine-agnostic CoreServiceBag and performs identical setup without
   * relying on concrete Rapier world types.
   */
  public registerWithServices(bag: CoreServiceBag): void {
    if (!bag.renderingContext) {
      throw new Error("RigidBodyPlugin requires RenderingContext");
    }

    this.__internalSetup({
      world: bag.world,
      eventBus: bag.eventBus,
      logger: bag.logger,
      studio: bag.studio,
      renderingContext: bag.renderingContext,
      renderOrchestrator: (bag.studio as any)?.renderOrchestrator,
      ui: (bag.studio as any)?.ui,
      scheduler: (bag as any).scheduler || (bag.studio as any)?.getRuntimeScheduler?.(),
    });
  }

  /** Unified internal setup used by both legacy register() and new registerWithServices(). */
  private __internalSetup(deps: {
    world: any;
    eventBus: any;
    logger: { info?: (...a: any[]) => void; warn?: (...a: any[]) => void; error?: (...a: any[]) => void };
    studio: any;
    renderingContext: any;
    renderOrchestrator: any;
    ui: any;
    scheduler?: { register: (loop: any) => void };
  }): void {
    this.logger = deps.logger || {};
    this.eventBusRef = deps.eventBus;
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
      const rbRenderer = new RigidBodyRenderer(deps.renderingContext, deps.world as any);
      this.rigidBodyRenderer = rbRenderer;
      deps.renderOrchestrator?.registerRenderer(rbRenderer);
      deps.logger.info?.("RigidBodyPlugin: RigidBodyRenderer registered via plugin.");
    } catch {
      /* swallow renderer registration issues (e.g., headless test env) */
    }

    // Register velocity vector renderer (moved out of Studio to avoid plugin-layer import in core/studio)
    try {
      const velocityRenderer = new VelocityVectorRenderer(deps.renderingContext, deps.world as any);
      this.velocityRenderer = velocityRenderer;
      deps.renderOrchestrator?.registerRenderer(velocityRenderer);
      deps.logger.info?.("RigidBodyPlugin: VelocityVectorRenderer registered via plugin.");
    } catch {
      /* swallow velocity renderer issues */
    }

    // Bind scene builder context lazily here (ensures UI/world/renderingContext available)
    try {
      __setRigidBodySceneBuilderContext({
        ui: deps.ui,
        world: deps.world,
        renderingContext: deps.renderingContext,
        physicsEngine: this.physicsEngine,
      });
    } catch {
      /* ignore context binding errors */
    }

    // Task25: Register physics stepping runtime loop (engine advance separated from ECS sync system)
    if (deps.scheduler && !this.physicsRuntimeLoopRegistered) {
      try {
        const loop = {
          id: "physics-core",
          priority: 90, // run before default (100) so ECS systems observe post-step state
          active: true,
          tick: (_dtSeconds: number) => {
            try {
              this.physicsEngine.step();
            } catch {
              /* ignore physics step errors */
            }
          },
        };
        deps.scheduler.register(loop);
        this.physicsRuntimeLoopRegistered = true;
        deps.logger.info?.("RigidBodyPlugin: physics runtime loop registered (Task25)");
      } catch {
        /* ignore scheduler registration errors */
      }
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

  // Task24 incremental: expose control panel provider (gravity & timestep + spawn + tower)
  public getControlPanelProvider(): import("@interfaces/IControlPanelProvider").IControlPanelProvider | undefined {
    if (this.controlPanelProviderInitialized) return this.controlPanelProvider;
    this.controlPanelProviderInitialized = true;
    try {
      const physicsRef = this.physicsEngine;
      this.controlPanelProvider = {
        providerId: "rigid-body-provider",
        getParameterGroups: () => [this.buildPhysicsSettingsGroup(), this.buildSpawnGroup(), this.buildTowerGroup()],
        getCurrentParameters: () => ({
          physicsSettings: {
            gravityX: physicsRef.getGravity().x,
            gravityY: physicsRef.getGravity().y,
            gravityZ: physicsRef.getGravity().z,
            timestep: physicsRef.getTimestep(),
          },
        }),
        updateParameter: (groupId: string, parameterId: string, value: unknown) => this.updatePhysicsParameter(groupId, parameterId, value),
      } as any;
    } catch {
      /* swallow provider construction */
    }
    return this.controlPanelProvider;
  }

  // New: separate physics settings only (no spawn)
  private buildPhysicsSettingsGroup(): any {
    return {
      id: "physicsSettings",
      title: "Physics Settings",
      schema: [
        { id: "gravityX", label: "Gravity X", type: "number", defaultValue: this.physicsEngine.getGravity().x, min: -50, max: 50, step: 0.1 },
        { id: "gravityY", label: "Gravity Y", type: "number", defaultValue: this.physicsEngine.getGravity().y, min: -50, max: 50, step: 0.1 },
        { id: "gravityZ", label: "Gravity Z", type: "number", defaultValue: this.physicsEngine.getGravity().z, min: -50, max: 50, step: 0.1 },
        { id: "timestep", label: "Time Step", type: "number", defaultValue: this.physicsEngine.getTimestep(), min: 1 / 240, max: 1 / 30, step: 0.0001 },
      ],
      actions: [],
    };
  }

  private buildSpawnGroup(): any {
    return {
      id: "spawn",
      title: "Spawn Objects",
      schema: [
        { id: "spawnCount", label: "Spawn Count", type: "number", defaultValue: 1, min: 1, max: 500, step: 1 },
        {
          id: "shape",
          label: "Shape",
          type: "select",
          defaultValue: "cube",
          options: [
            { label: "Cube", value: "cube" },
            { label: "Sphere", value: "sphere" },
            { label: "Cylinder", value: "cylinder" },
          ],
        },
        { id: "radius", label: "Radius", type: "number", defaultValue: 0.5, min: 0.01, max: 10, step: 0.01 },
      ],
      actions: [
        {
          id: "spawn",
          label: "Spawn",
          handler: (state: Record<string, unknown>) => this.handleSpawn(state),
        },
      ],
    };
  }

  private buildTowerGroup(): any {
    return {
      id: "tower",
      title: "Tower Builder",
      schema: [
        { id: "rows", label: "Rows", type: "number", defaultValue: 5, min: 1, max: 50, step: 1 },
        { id: "blocksPerRow", label: "Blocks / Row", type: "number", defaultValue: 5, min: 1, max: 50, step: 1 },
        { id: "spacing", label: "Spacing", type: "number", defaultValue: 1.2, min: 0.5, max: 5, step: 0.1 },
        { id: "jitter", label: "Jitter", type: "number", defaultValue: 0.05, min: 0, max: 1, step: 0.01 },
      ],
      actions: [
        {
          id: "buildTower",
          label: "Build Tower",
          handler: async (state: Record<string, unknown>) => this.handleBuildTower(state),
        },
      ],
    };
  }

  private handleSpawn(state: Record<string, unknown>): void {
    try {
      (this.creationService as any)?.createFromUIState?.(
        {
          shape: state.shape || "cube",
          spawnCount: state.spawnCount || 1,
          radius: state.radius,
        },
        this.ecsWorld
      );
    } catch {
      this.logger.warn?.("RigidBodyPlugin: spawn action failed");
    }
  }

  private async handleBuildTower(state: Record<string, unknown>): Promise<void> {
    try {
      const builder = this.getSceneBuilder();
      if (builder) {
        const result = await builder.buildScene("tower", {
          rows: Number(state.rows ?? 0),
          blocksPerRow: Number(state.blocksPerRow ?? 0),
          spacing: Number(state.spacing ?? 1),
          jitter: Number(state.jitter ?? 0),
        } as any);
        if (!result.success) {
          this.logger.warn?.("RigidBodyPlugin: tower build failed", result.error);
        }
      }
    } catch (e) {
      this.logger.warn?.("RigidBodyPlugin: tower build threw", e);
    }
  }

  private updatePhysicsParameter(groupId: string, parameterId: string, value: unknown): void {
    if (groupId !== "physicsSettings") return;
    try {
      const g = this.physicsEngine.getGravity();
      if (parameterId === "gravityX") {
        this.physicsEngine.setGravity({ x: Number(value), y: g.y, z: g.z });
      } else if (parameterId === "gravityY") {
        this.physicsEngine.setGravity({ x: g.x, y: Number(value), z: g.z });
      } else if (parameterId === "gravityZ") {
        this.physicsEngine.setGravity({ x: g.x, y: g.y, z: Number(value) });
      } else if (parameterId === "timestep") {
        this.physicsEngine.setTimestep(Number(value));
      }
      // Publish generic runtime config change (Task25 event rename)
      try {
        const payload: any = { groupId, parameterId, value };
        this.eventBusRef?.publish?.("runtime-config-changed", payload);
        this.eventBusRef?.publish?.("physics-settings-changed", { [parameterId]: value }); // transitional legacy event
      } catch {
        /* ignore publish errors */
      }
    } catch {
      /* ignore param errors */
    }
  }

  // Task 18: expose scene builder lazily so PluginRegistry can auto-select it.
  getSceneBuilder(): RigidBodySceneBuilder | undefined {
    if (!this.sceneBuilder) this.sceneBuilder = new RigidBodySceneBuilder();
    return this.sceneBuilder;
  }

  /**
   * Phase 5.6: Plugin lifecycle management
   * Called when plugin is activated/deactivated during scene switching
   */
  public setActive(active: boolean): void {
    this.logger.info?.(`RigidBodyPlugin: setActive(${active}) called`);

    if (!active) {
      // Clear renderers when deactivated
      try {
        this.rigidBodyRenderer?.clear();
        this.velocityRenderer?.clear();
        this.logger.info?.("RigidBodyPlugin: renderers cleared");
      } catch (e) {
        this.logger.warn?.("RigidBodyPlugin: error clearing renderers", e);
      }

      // Clear ECS world entities
      try {
        const entities = this.ecsWorld.getEntities();
        for (const entity of entities) {
          this.ecsWorld.removeEntity(entity.id);
        }
        this.logger.info?.("RigidBodyPlugin: ECS world cleared");
      } catch (e) {
        this.logger.warn?.("RigidBodyPlugin: error clearing ECS world", e);
      }
    }
  }
}
