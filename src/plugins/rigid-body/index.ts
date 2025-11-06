import { BaseSimulationPlugin } from "@core/BaseSimulationPlugin";
import { getLogger } from "@core/SharedLogger";
import type { System } from "@core/System";
import { World as ECSWorld } from "@core/World";
import { World as RapierWorld } from "@dimforge/rapier3d-compat";
import type { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import type { IEntityCreationService } from "@interfaces/IEntityCreationService";
import type { IParameterSchema } from "@interfaces/IParameterSchema";
import type { IPhysicsEngine } from "@interfaces/IPhysicsEngine";
import type { IStudio } from "@interfaces/IStudio";
import { maintainGround } from "./improvements/ground";
import { PhysicsEngineAdapter } from "./PhysicsEngineAdapter";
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

export class RigidBodyPlugin extends BaseSimulationPlugin {
  private physicsEngine: IPhysicsEngine;
  private creationService: IEntityCreationService;
  private adapter: PhysicsQueryAdapter | undefined;
  private sceneBuilder: RigidBodySceneBuilder | undefined;
  private physicsRuntimeLoopRegistered = false;
  private controlPanelProvider: import("@interfaces/IControlPanelProvider").IControlPanelProvider | undefined;
  private massColoringEnabled = false;
  private rigidBodyRenderer: RigidBodyRenderer | undefined;
  private ownsPhysicsEngine = false;

  constructor(
    physicsEngine: IPhysicsEngine | undefined,
    private ecsWorld: ECSWorld
  ) {
    super();
    // If no physics engine provided, create our own
    if (!physicsEngine) {
      physicsEngine = new PhysicsEngineAdapter(getLogger());
      this.ownsPhysicsEngine = true;
    }
    this.physicsEngine = physicsEngine;
    this.creationService = new RigidBodyCreationService(this.physicsEngine);
  }

  getName(): string {
    return "Rigid Body Plugin";
  }

  register(rapierWorld: RapierWorld, context: IStudio): void {
    const graphics = (context as any).graphics;
    const renderingContext = graphics?.getRenderingContext?.() || graphics;

    this.registerWithServices({
      world: context.world as any,
      eventBus: (context as any).eventBus,
      logger: context.logger,
      studio: context,
      renderingContext,
    });
  }

  protected createSystems(): System[] {
    this.adapter = new PhysicsQueryAdapter();

    return [
      new ForceApplicationSystem(this.world as any, this.eventBus as any),
      new PhysicsSystem(this.physicsEngine, this.world, this.adapter, this.eventBus as any),
      new RigidBodyDebugSystem(this.world as any, this.eventBus as any),
      new MetricsSamplerSystem(this.world as any, this.eventBus as any),
      new InputSystem(this.world as any, this.eventBus as any),
    ];
  }

  protected createRenderers(): any[] {
    this.rigidBodyRenderer = new RigidBodyRenderer(this.renderingContext, this.world as any);
    const velocityRenderer = new VelocityVectorRenderer(this.renderingContext, this.world as any);

    return [this.rigidBodyRenderer, velocityRenderer];
  }

  protected onSetupComplete(bag: CoreServiceBag): void {
    maintainGround(this.world as any, this.physicsEngine);

    __setRigidBodySceneBuilderContext({
      ui: (bag.studio as any)?.ui,
      world: this.world,
      renderingContext: this.renderingContext,
      physicsEngine: this.physicsEngine,
    });

    const scheduler = (bag as any).scheduler || (bag.studio as any)?.getRuntimeScheduler?.();
    if (scheduler && !this.physicsRuntimeLoopRegistered) {
      scheduler.register({
        id: "physics-core",
        priority: 90,
        active: true,
        tick: () => this.physicsEngine.step(),
      });
      this.physicsRuntimeLoopRegistered = true;
      this.logger.info?.("RigidBodyPlugin: physics runtime loop registered");
    }
  }

  getParameterSchema(): IParameterSchema | null {
    return rigidBodyParameterSchema as IParameterSchema;
  }

  getEntityCreationService(): IEntityCreationService | null {
    return this.creationService;
  }

  // Task24 incremental: expose control panel provider (gravity & timestep + spawn + tower + visualization)
  public getControlPanelProvider(): import("@interfaces/IControlPanelProvider").IControlPanelProvider | undefined {
    if (this.controlPanelProvider) return this.controlPanelProvider;

    const physicsRef = this.physicsEngine;
    this.controlPanelProvider = {
      providerId: "rigid-body-provider",
      getParameterGroups: () => [this.buildPhysicsSettingsGroup(), this.buildSpawnGroup(), this.buildTowerGroup(), this.buildVisualizationGroup()],
      getCurrentParameters: () => ({
        physicsSettings: {
          gravityX: physicsRef.getGravity().x,
          gravityY: physicsRef.getGravity().y,
          gravityZ: physicsRef.getGravity().z,
          timestep: physicsRef.getTimestep(),
        },
        visualization: {
          massColoring: this.massColoringEnabled,
        },
      }),
      updateParameter: (groupId: string, parameterId: string, value: unknown) => this.updatePhysicsParameter(groupId, parameterId, value),
    } as any;

    return this.controlPanelProvider;
  }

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
          handler: (state: Record<string, unknown>) => this.buildTower(state),
        },
      ],
    };
  }

  private buildVisualizationGroup(): any {
    return {
      id: "visualization",
      title: "Visualization",
      schema: [{ id: "massColoring", label: "Mass Color Gradient", type: "boolean", defaultValue: false }],
      actions: [],
    };
  }

  private handleSpawn(state: Record<string, unknown>): void {
    (this.creationService as any)?.createFromUIState?.(
      {
        shape: state.shape || "cube",
        spawnCount: state.spawnCount || 1,
        radius: state.radius,
      },
      this.ecsWorld
    );
  }

  private async buildTower(state: Record<string, unknown>): Promise<void> {
    const builder = this.getSceneBuilder();
    if (!builder) return;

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

  private updatePhysicsParameter(groupId: string, parameterId: string, value: unknown): void {
    if (groupId === "visualization") {
      if (parameterId === "massColoring") {
        this.massColoringEnabled = Boolean(value);
        // Update renderer if it exists
        if (this.rigidBodyRenderer && "setMassColoringEnabled" in this.rigidBodyRenderer) {
          (this.rigidBodyRenderer as any).setMassColoringEnabled(this.massColoringEnabled);
        }
        this.eventBus?.publish?.("runtime-config-changed", { groupId, parameterId, value });
      }
      return;
    }
    if (groupId !== "physicsSettings") return;
    try {
      const g = this.physicsEngine.getGravity();
      const numValue = Number(value);

      const gravityMap: Record<string, { x: number; y: number; z: number }> = {
        gravityX: { x: numValue, y: g.y, z: g.z },
        gravityY: { x: g.x, y: numValue, z: g.z },
        gravityZ: { x: g.x, y: g.y, z: numValue },
      };

      if (gravityMap[parameterId]) {
        this.physicsEngine.setGravity(gravityMap[parameterId]);
      } else if (parameterId === "timestep") {
        this.physicsEngine.setTimestep(numValue);
      }

      this.eventBus?.publish?.("runtime-config-changed", { groupId, parameterId, value });
      this.eventBus?.publish?.("physics-settings-changed", { [parameterId]: value });
    } catch {
      /* ignore param errors */
    }
  }

  getSceneBuilder(): RigidBodySceneBuilder | undefined {
    if (!this.sceneBuilder) this.sceneBuilder = new RigidBodySceneBuilder();
    return this.sceneBuilder;
  }

  /**
   * Phase 5.6: Plugin lifecycle management
   * Called when plugin is activated/deactivated during scene switching
   */
  protected onCleanup(): void {
    this.logger.info?.("RigidBodyPlugin: cleanup initiated");
  }

  public setActive(active: boolean): void {
    if (!active) {
      const entities = this.ecsWorld.getEntities();
      for (const entity of entities) {
        this.ecsWorld.removeEntity(entity.id);
      }
    }
  }
}
