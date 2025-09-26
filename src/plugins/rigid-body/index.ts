import { PhysicsEngine } from '@core/PhysicsEngine';
import { System } from '@core/System';
import { World as ECSWorld } from '@core/World';
import { ISimulationPlugin } from '@interfaces/ISimulationPlugin';
import { ISceneBuilder, SceneBuildParameters, SceneBuildResult } from '@interfaces/ISceneBuilder';
import { IStudio } from '@interfaces/IStudio';

import { rigidBodyParameterSchema } from './parameterSchema';
import { ForceApplicationSystem } from './systems/ForceApplicationSystem';
import { InputSystem } from './systems/InputSystem';
import { MetricsSamplerSystem } from './systems/MetricsSamplerSystem';
import { PhysicsSystem } from './systems/PhysicsSystem';
import { RigidBodyDebugSystem } from './systems/RigidBodyDebugSystem';

import { World as RapierWorld } from '@dimforge/rapier3d-compat';
import { IEntityCreationService } from '@interfaces/IEntityCreationService';
import { IParameterSchema } from '@interfaces/IParameterSchema';
import { ensureGroundPlane } from './improvements/ground';
import { PhysicsQueryAdapter } from './physics/PhysicsQueryAdapter';
import { RigidBodyCreationService } from './RigidBodyCreationService';
import { RigidBodyRenderer } from './RigidBodyRenderer';
import { RigidBodySceneBuilder } from './RigidBodySceneBuilder';
import { RigidBodyTowerBuilder } from './RigidBodyTowerBuilder';
import { VelocityVectorRenderer } from './VelocityVectorRenderer';

export class RigidBodyPlugin implements ISimulationPlugin, ISceneBuilder {
  private systems: System[] = [];
  private creationService: IEntityCreationService;
  private towerBuilder: RigidBodyTowerBuilder | undefined;
  private sceneBuilder: RigidBodySceneBuilder | undefined;
  private adapter: PhysicsQueryAdapter | undefined;
  constructor(private physicsEngine: PhysicsEngine, private ecsWorld: ECSWorld) {
    // Systems are now lazily created during register() when the true event bus is available.
    // This avoids constructing systems with invalid placeholder dependencies.
    this.creationService = new RigidBodyCreationService(physicsEngine);
  }

  getName(): string {
    return 'Rigid Body Plugin';
  }

  register(rapierWorld: RapierWorld, context: IStudio): void {
    // Lazy create adapter at registration time so PhysicsSystem can both populate and consume it.
    this.adapter = new PhysicsQueryAdapter();

    // Create tower builder with plugin services
    this.towerBuilder = new RigidBodyTowerBuilder(
      this.creationService,
      context.world,
      context.graphics,
      context.eventBus
    );

    // Create scene builder for ISceneBuilder interface implementation
    this.sceneBuilder = new RigidBodySceneBuilder(
      context.graphics,
      context.world,
      context
    );

    // Construct systems in explicit order: force application -> physics -> debug -> metrics -> input
    this.systems = [
      new ForceApplicationSystem(context.world as any, context.eventBus as any),
      new PhysicsSystem(this.physicsEngine, context.world, this.adapter, context.eventBus as any),
      new RigidBodyDebugSystem(context.world as any, context.eventBus as any),
      new MetricsSamplerSystem(context.world as any, context.eventBus as any),
      new InputSystem(context.world as any, context.eventBus as any),
    ];
    for (const system of this.systems) context.world.addSystem(system);

    // Task 17: Ensure ground plane exists (idempotent)
    try { ensureGroundPlane(context.world as any, this.physicsEngine); } catch { /* non-fatal */ }

    // Register plugin-owned renderers with the studio's render orchestrator (architecture: visualization lives with plugin)
    try {
      const rbRenderer = new RigidBodyRenderer((context.graphics as any), context.world as any);
      (context as any).renderOrchestrator?.registerRenderer(rbRenderer);
      context.logger.info?.('RigidBodyPlugin: RigidBodyRenderer registered via plugin.');
    } catch { /* swallow renderer registration issues (e.g., headless test env) */ }

    // Register velocity vector renderer (moved out of Studio to avoid plugin-layer import in core/studio)
    try {
      const velocityRenderer = new VelocityVectorRenderer((context.graphics as any), context.world as any);
      (context as any).renderOrchestrator?.registerRenderer(velocityRenderer);
      context.logger.info?.('RigidBodyPlugin: VelocityVectorRenderer registered via plugin.');
    } catch { /* swallow velocity renderer issues */ }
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

  // ISceneBuilder implementation - delegate to the internal scene builder
  canBuildScene(sceneType: string): boolean {
    return this.sceneBuilder?.canBuildScene(sceneType) ?? false;
  }

  async buildScene(sceneType: string, parameters: SceneBuildParameters): Promise<SceneBuildResult> {
    if (!this.sceneBuilder) {
      return {
        success: false,
        entityCount: 0,
        error: 'Scene builder not initialized. Plugin registration may have failed.'
      };
    }
    return this.sceneBuilder.buildScene(sceneType, parameters);
  }

  /**
   * Get the tower builder service for rigid body tower construction.
   * Available after register() is called.
   */
  getTowerBuilder(): RigidBodyTowerBuilder | null {
    return this.towerBuilder || null;
  }
}
