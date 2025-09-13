import { IRenderer } from '../../../src/interfaces/IRenderer';
import { GraphicsManager } from '../../../src/core/GraphicsManager';
import { World as ECSWorld } from '../../../src/core/World'; // Renamed to avoid conflict with Rapier's World
import { Position } from './components/Position';
import { Rotation } from './components/Rotation';
import * as THREE from 'three';
import { World as RapierWorld } from '@dimforge/rapier3d-compat';

export class RigidBodyRenderer implements IRenderer {
  constructor(private graphicsManager: GraphicsManager, private world: ECSWorld) {}

  update(rapierWorld: RapierWorld, scene: THREE.Scene, deltaTime: number): void {
    // For now, we'll just re-render all rigid bodies.
    // In a more optimized version, we would only update changed bodies.
    this.render();
  }

  render(): void {
    const entities = this.world.getEntities();
    for (const entity of entities) {
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);

      if (position && rotation) {
        // Check if mesh already exists, if so, update it, otherwise add it
        // For simplicity, we'll always add for now, and rely on GraphicsManager to handle updates
        this.graphicsManager.addMesh(
          entity.id,
          { x: position.x, y: position.y, z: position.z },
          { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
          'cube',
        );
      }
    }
  }

  clear(): void {
    // Clear all meshes managed by this renderer
    const entities = this.world.getEntities();
    for (const entity of entities) {
      this.graphicsManager.removeMesh(entity.id);
    }
  }

  dispose(): void {
    this.clear();
    // Any other cleanup if necessary
  }
}
