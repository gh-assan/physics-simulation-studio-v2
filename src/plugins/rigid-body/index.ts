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
  // Optional control panel provider (Task24 incremental UI decoupling)
  private controlPanelProviderInitialized = false;
  private controlPanelProvider: import("@interfaces/IControlPanelProvider").IControlPanelProvider | undefined;
  private logger: { info?: (...a: any[]) => void; warn?: (...a: any[]) => void } = {};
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
    this.logger = deps.logger || {};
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

  // Task24 incremental: expose control panel provider (gravity & timestep + spawn) without removing legacy UI.
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore - interface extension in progress (getControlPanelProvider not yet on ISimulationPlugin)
  public getControlPanelProvider(): import("@interfaces/IControlPanelProvider").IControlPanelProvider | undefined {
    if (this.controlPanelProviderInitialized) return this.controlPanelProvider;
    this.controlPanelProviderInitialized = true;
    try {
      const physicsRef = this.physicsEngine;
      const provider: import("@interfaces/IControlPanelProvider").IControlPanelProvider = {
        providerId: "rigid-body-provider",
        getParameterGroups: () => {
          const groups: any[] = [
            {
              id: "physics",
              title: "Physics (Plugin)",
              schema: [
                { id: "gravityY", label: "Gravity Y", type: "number", defaultValue: physicsRef.getGravity().y, min: -50, max: 50, step: 0.1 },
                { id: "timestep", label: "Time Step", type: "number", defaultValue: physicsRef.getTimestep(), min: 1 / 240, max: 1 / 30, step: 0.0001 },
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
                  handler: (state: Record<string, unknown>) => {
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
                  },
                },
              ],
            },
          ];
          // Tower parameters (previously in legacy schema) moved under separate group
          groups.push({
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
                handler: async (state: Record<string, unknown>) => {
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
                },
              },
            ],
          });
          return groups;
        },
        getCurrentParameters: () => ({ physics: { gravityY: physicsRef.getGravity().y, timestep: physicsRef.getTimestep() } }),
        updateParameter: (groupId: string, parameterId: string, value: unknown) => {
          if (groupId !== "physics") return;
          try {
            if (parameterId === "gravityY") {
              const g = physicsRef.getGravity();
              physicsRef.setGravity({ x: g.x, y: Number(value), z: g.z });
            } else if (parameterId === "timestep") {
              physicsRef.setTimestep(Number(value));
            }
          } catch {
            /* ignore param errors */
          }
        },
      } as any;
      this.controlPanelProvider = provider;
    } catch {
      /* swallow provider construction */
    }
    return this.controlPanelProvider;
  }

  // Task 18: expose scene builder lazily so PluginRegistry can auto-select it.
  getSceneBuilder(): RigidBodySceneBuilder | undefined {
    if (!this.sceneBuilder) this.sceneBuilder = new RigidBodySceneBuilder();
    return this.sceneBuilder;
  }
}
