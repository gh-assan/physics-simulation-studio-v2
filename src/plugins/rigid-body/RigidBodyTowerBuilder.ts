import { Entity } from '@core/Entity';
import { World } from '@core/World';
import { IApplicationEventBus, IStudioEventMap } from '@interfaces/IApplicationEventBus';
import { IEntityCreationService } from '@interfaces/IEntityCreationService';
import { IGraphicsManager } from '@interfaces/IGraphicsManager';
import { PhysicsBody } from './components/PhysicsBody';

/**
 * RigidBodyTowerBuilder
 * ---------------------
 * Plugin-specific service for building towers of rigid body entities.
 * Handles tower creation, reset logic, and event emission.
 *
 * This encapsulates the rigid-body specific logic that was previously in Studio.buildTower.
 */
export class RigidBodyTowerBuilder {
  constructor(
    private entityCreationService: IEntityCreationService,
    private world: World,
    private graphics: IGraphicsManager,
    private eventBus: IApplicationEventBus<IStudioEventMap>
  ) {}

  /**
   * Clear all rigid body entities from the world while preserving infrastructure.
   * Returns the count of removed entities and emits 'tower-cleared' event if count > 0.
   */
  private clearRigidBodies(): number {
    const entities = this.world.getEntities();
    const rigidBodyEntities = entities.filter(entity => {
      // Check if entity has a physics body component (any component with mass property)
      const components = entity.snapshotComponents();
      return components.some((component: any) =>
        component &&
        typeof component.mass === 'number' &&
        component.mass !== Infinity // Exclude ground plane/static objects
      );
    });

    // Remove rigid body entities and their meshes
    for (const entity of rigidBodyEntities) {
      // Remove mesh from graphics manager
      try {
        this.graphics.removePhysicsObject(entity.id);
      } catch {
        // Also try removing via removeMesh (handles both creation paths)
        try {
          this.graphics.removeMesh(entity.id);
        } catch {
          // Ignore if mesh doesn't exist in either form
        }
      }

      // Remove entity from world
      this.world.removeEntity(entity.id);
    }

    const count = rigidBodyEntities.length;

    // Emit event if entities were removed
    if (count > 0) {
      this.eventBus.publish('tower-cleared', { count });
    }

    return count;
  }

  /**
   * Constructs a tower of blocks using the rigid-body plugin components.
   */
  public buildTower(params: { rows: number; blocksPerRow: number; spacing: number; jitter?: number }, options: { reset?: boolean } = {}): void {
    const { rows, blocksPerRow, spacing, jitter = 0 } = params;
    const { reset = true } = options; // Default to reset=true

    if (rows <= 0 || blocksPerRow <= 0) return;

    // Clear previous rigid bodies if reset is enabled
    if (reset) {
      this.clearRigidBodies();
    }

    let count = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < blocksPerRow; c++) {
        const x = (c - (blocksPerRow - 1) / 2) * spacing + (Math.random() * 2 - 1) * jitter;
        const y = r * spacing * 1.1 + 0.5; // slight vertical spacing
        const z = (Math.random() * 2 - 1) * jitter;

        const entity = this.entityCreationService.createPhysicsObject({
          shape: 'cube',
          size: { x: 1, y: 1, z: 1 },
          mass: 1,
          friction: 0.5,
          restitution: 0.1,
          position: { x, y, z },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          world: this.world,
        });

        // Note: No eager mesh creation - let the renderer handle mesh creation
        // to prevent duplication issues (Task 18)
        count++;
      }
    }

    this.eventBus.publish('demo-scene-built', { total: count });
  }
}

