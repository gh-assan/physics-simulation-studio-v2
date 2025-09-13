import { IRenderer } from '@interfaces/IRenderer';
import { GraphicsManager } from '@core/GraphicsManager';
import { World as ECSWorld } from '@core/World'; // Renamed to avoid conflict with Rapier's World
import { Position } from './components/Position';
import { Rotation } from './components/Rotation';
import * as THREE from 'three';
import { World as RapierWorld } from '@dimforge/rapier3d-compat';

export class RigidBodyRenderer implements IRenderer {
  private created: Set<string> = new Set();

  constructor(private graphicsManager: GraphicsManager, private world: ECSWorld) {}

  update(rapierWorld: RapierWorld, scene: THREE.Scene, deltaTime: number): void {
    const entities = this.world.getEntities();
    for (const entity of entities) {
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);
      if (!position || !rotation) continue;

      if (!this.created.has(entity.id)) {
        this.graphicsManager.addMesh(
          entity.id,
          { x: position.x, y: position.y, z: position.z },
          { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
          'cube'
        );
        this.created.add(entity.id);
      } else {
        this.graphicsManager.updateMesh(
          entity.id,
          { x: position.x, y: position.y, z: position.z },
          { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w }
        );
      }
    }
  }

  clear(): void {
    const entities = this.world.getEntities();
    for (const entity of entities) {
      if (this.created.has(entity.id)) {
        this.graphicsManager.removeMesh(entity.id);
        this.created.delete(entity.id);
      }
    }
  }

  dispose(): void {
    this.clear();
    // Any other cleanup if necessary
  }
}
