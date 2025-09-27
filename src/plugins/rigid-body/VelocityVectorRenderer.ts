import { World as ECSWorld } from "@core/World";
import { World as RapierWorld } from "@dimforge/rapier3d-compat";
import { IGraphicsManager } from "@interfaces/IGraphicsManager";
import { IRenderer } from "@interfaces/IRenderer";
import * as THREE from "three";
import { Position } from "./components/Position";
import { Rotation } from "./components/Rotation";
import { Velocity } from "./components/Velocity";

/**
 * VelocityVectorRenderer
 * Creates a THREE.Line per entity with Position/Rotation/Velocity components.
 * Line start at entity position, end at position + velocity (linear components) scaled by 1 (1:1 mapping for test simplicity).
 * Removed when Velocity component absent.
 */
export class VelocityVectorRenderer implements IRenderer {
  private created: Map<string, THREE.Line> = new Map();

  constructor(
    private graphics: IGraphicsManager,
    private world: ECSWorld,
  ) {}

  update(_physicsWorld: RapierWorld, scene: THREE.Scene, _delta: number): void {
    const entities = this.world.getEntities();
    const stillPresent = new Set<string>();
    for (const e of entities) {
      const pos = e.getComponent(Position);
      const rot = e.getComponent(Rotation); // future orientation application if needed
      const vel = e.getComponent(Velocity);
      if (!pos || !rot || !vel) continue;
      stillPresent.add(e.id);
      const _magnitude = Math.sqrt(
        vel.linearX ** 2 + vel.linearY ** 2 + vel.linearZ ** 2,
      );
      // Create or update
      let line = this.created.get(e.id);
      if (!line) {
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(2 * 3); // two points
        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(positions, 3),
        );
        const material = new THREE.LineBasicMaterial({ color: 0xff0000 });
        line = new THREE.Line(geometry, material);
        line.userData.__velocityVector = e.id;
        scene.add(line);
        this.created.set(e.id, line);
      }
      const arr = (line.geometry as THREE.BufferGeometry).getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      // Start point (entity position)
      arr.setXYZ(0, pos.x, pos.y, pos.z);
      // End point position + velocity (scaled by 1 for test expectations)
      const scale = 1; // direct mapping
      arr.setXYZ(
        1,
        pos.x + vel.linearX * scale,
        pos.y + vel.linearY * scale,
        pos.z + vel.linearZ * scale,
      );
      arr.needsUpdate = true;
    }
    // Remove lines whose entities lost velocity component or were removed
    for (const [id, line] of this.created.entries()) {
      if (!stillPresent.has(id)) {
        // Check if entity still exists AND has velocity; if not, remove
        const entity = this.world.getEntities().find((en) => en.id === id);
        if (!entity || !entity.getComponent(Velocity)) {
          line.parent?.remove(line);
          this.created.delete(id);
        }
      } else {
        // Entity present; verify velocity still there
        const entity = this.world.getEntities().find((en) => en.id === id);
        if (entity && !entity.getComponent(Velocity)) {
          line.parent?.remove(line);
          this.created.delete(id);
        }
      }
    }
  }

  clear(): void {
    for (const [, line] of this.created) {
      line.parent?.remove(line);
    }
    this.created.clear();
  }

  dispose(): void {
    this.clear();
  }
}
