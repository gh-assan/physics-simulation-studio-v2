/**
 * RigidBodySceneBuilder
 *
 * Implements ISceneBuilder for the rigid-body plugin, providing scene building
 * capabilities for tower and empty scenes. This replaces the hardcoded
 * Studio.buildTower method with plugin-delegated scene building.
 *
 * Part of Task 18 architectural refactor to eliminate core-plugin coupling.
 */

import { ISceneBuilder, SceneType, SceneBuildResult, SceneBuildParameters } from '@interfaces/ISceneBuilder';
import { ISimulationPlugin } from '@interfaces/ISimulationPlugin';
import { IGraphicsManager } from '@interfaces/IGraphicsManager';
import { World as ECSWorld } from '@core/World';
import { Entity } from '@core/Entity';
import { IStudio } from '@interfaces/IStudio';
import { System } from '@core/System';
import { IEntityCreationService } from '@interfaces/IEntityCreationService';
import { RigidBodyTowerBuilder } from './RigidBodyTowerBuilder';
import { Position } from './components/Position';
import { Rotation } from './components/Rotation';
import { PhysicsBody } from './components/PhysicsBody';

export class RigidBodySceneBuilder implements ISceneBuilder {
  private towerBuilder: RigidBodyTowerBuilder;
  private entityCreationService: IEntityCreationService;

  constructor(
    private graphics: IGraphicsManager,
    private world: ECSWorld,
    private studio: IStudio
  ) {
    // Get the entity creation service from the plugin system
    // This is a temporary approach until we fully refactor plugin registration
    this.entityCreationService = this.createEntityCreationService();

    this.towerBuilder = new RigidBodyTowerBuilder(
      this.entityCreationService,
      this.world,
      this.graphics,
      this.studio.eventBus
    );
  }

  // ISceneBuilder implementation
  canBuildScene(sceneType: string): boolean {
    return sceneType === SceneType.TOWER ||
           sceneType === SceneType.EMPTY ||
           sceneType === 'tower' ||
           sceneType === 'empty';
  }

  async buildScene(sceneType: string, parameters: SceneBuildParameters): Promise<SceneBuildResult> {
    try {
      if (!this.canBuildScene(sceneType)) {
        return {
          success: false,
          entityCount: 0,
          error: `Unsupported scene type: ${sceneType}`
        };
      }

      if (sceneType === SceneType.EMPTY || sceneType === 'empty') {
        return await this.buildEmptyScene(parameters);
      }

      if (sceneType === SceneType.TOWER || sceneType === 'tower') {
        return await this.buildTowerScene(parameters);
      }

      return {
        success: false,
        entityCount: 0,
        error: `Unsupported scene type: ${sceneType}`
      };
    } catch (error) {
      return {
        success: false,
        entityCount: 0,
        error: `Scene building failed: ${(error as Error).message}`
      };
    }
  }

  // ISimulationPlugin implementation (delegated to main plugin)
  getName(): string {
    return 'rigid-body';
  }

  register(): void {
    // This scene builder is a facade - actual registration handled by main plugin
  }

  getSystems(): System[] {
    // Return empty array - systems are managed by the main plugin
    return [];
  }

  getParameterSchema() {
    // Return null - parameter schema managed by main plugin
    return null;
  }

  // Private scene building methods
  private async buildEmptyScene(parameters: SceneBuildParameters): Promise<SceneBuildResult> {
    // Clear all entities by calling the private clearRigidBodies method via towerBuilder
    // For now, we'll clear all entities in the world
    const entities = this.world.getEntities();
    const entityIds = entities.map(e => e.id);

    for (const entityId of entityIds) {
      try {
        this.graphics.removePhysicsObject(entityId);
      } catch {
        try {
          this.graphics.removeMesh(entityId);
        } catch {
          // Ignore if mesh doesn't exist
        }
      }
      this.world.removeEntity(entityId);
    }

    return {
      success: true,
      entityCount: 0,
      message: `Scene cleared - removed ${entityIds.length} entities`
    };
  }

  private async buildTowerScene(parameters: SceneBuildParameters): Promise<SceneBuildResult> {
    // Validate parameters
    const blockCount = parameters.blockCount ?? 5;
    const reset = parameters.reset ?? true;

    if (typeof blockCount !== 'number' || blockCount < 0 || blockCount > 50) {
      return {
        success: false,
        entityCount: 0,
        error: 'Invalid blockCount: must be a number between 0 and 50'
      };
    }

    // Clear existing entities if reset is enabled
    let clearedCount = 0;
    if (reset) {
      const entities = this.world.getEntities();
      clearedCount = entities.length;

      for (const entity of entities) {
        try {
          this.graphics.removePhysicsObject(entity.id);
        } catch {
          try {
            this.graphics.removeMesh(entity.id);
          } catch {
            // Ignore if mesh doesn't exist
          }
        }
        this.world.removeEntity(entity.id);
      }
    }

    // Build the tower using simplified row/column layout
    const rows = Math.ceil(Math.sqrt(blockCount));
    const blocksPerRow = Math.ceil(blockCount / rows);

    this.towerBuilder.buildTower({
      rows,
      blocksPerRow,
      spacing: 1.2,
      jitter: 0.1
    }, { reset: false }); // Don't reset again since we already cleared

    return {
      success: true,
      entityCount: blockCount,
      message: reset
        ? `Built tower with ${blockCount} blocks (cleared ${clearedCount} existing entities)`
        : `Built tower with ${blockCount} blocks`
    };
  }

  // Temporary helper to create entity creation service
  // TODO: Remove this when plugin registration is fully refactored
  private createEntityCreationService(): IEntityCreationService {
    return {
      getName(): string {
        return 'rigid-body-entity-service';
      },

      supports(kind: string): boolean {
        return kind === 'cube' || kind === 'sphere' || kind === 'cylinder';
      },

      createPhysicsObject(params: {
        shape: 'cube' | 'sphere' | 'cylinder';
        size?: any;
        mass: number;
        friction: number;
        restitution: number;
        position: { x: number; y: number; z: number };
        rotation: { x: number; y: number; z: number; w: number };
        world: ECSWorld;
      }) {
        // This is a simplified implementation for testing
        // The full implementation would be in the main plugin
        const entity = new Entity();

        // Add components
        entity.addComponent(new Position(params.position.x, params.position.y, params.position.z));
        entity.addComponent(new Rotation(params.rotation.x, params.rotation.y, params.rotation.z, params.rotation.w));
        entity.addComponent(new PhysicsBody(params.mass, params.restitution, params.friction));

        params.world.addEntity(entity);
        return entity;
      }
    };
  }
}
