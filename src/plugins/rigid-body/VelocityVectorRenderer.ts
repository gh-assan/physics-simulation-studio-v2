import { World as ECSWorld } from "@core/World";
import { IRenderer } from "@interfaces/IRenderer";
import type { RegistryHandle } from "@rendering/ObjectRegistryTypes";
import type { RenderingContext } from "@rendering/RenderingContext";
import { BufferAttribute, BufferGeometry, Line, Scene } from "@rendering/three";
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
  private created: Map<string, Line> = new Map();
  private handles: Map<string, RegistryHandle> = new Map();

  constructor(
    private readonly renderingContext: RenderingContext,
    private world: ECSWorld
  ) {}

  update(scene: Scene, _delta: number): void {
    const entities = this.world.getEntities();
    const { registry, materials } = this.renderingContext;
    const stillPresent = new Set<string>();

    for (const e of entities) {
      const pos = e.getComponent(Position);
      const rot = e.getComponent(Rotation);
      const vel = e.getComponent(Velocity);
      if (!pos || !rot || !vel) continue;

      stillPresent.add(e.id);

      // Create or update
      let line = this.created.get(e.id);
      if (!line) {
        const geometry = new BufferGeometry();
        const positions = new Float32Array(2 * 3); // two points
        geometry.setAttribute("position", new BufferAttribute(positions, 3));

        // Create material using RenderingContext
        const material = materials.create({ kind: "basic", colorHint: 0xff0000 }, { entityId: e.id, policyName: "default" });

        line = new Line(geometry, material);
        line.userData.__velocityVector = e.id;

        // Register and add to scene
        const handle = registry.create({ id: e.id, object: line });
        this.handles.set(e.id, handle);
        scene.add(line);
        this.created.set(e.id, line);
      }

      const arr = line.geometry.getAttribute("position") as BufferAttribute;
      // Start point (entity position)
      arr.setXYZ(0, pos.x, pos.y, pos.z);
      // End point position + velocity (scaled by 1 for test expectations)
      const scale = 1; // direct mapping
      arr.setXYZ(1, pos.x + vel.linearX * scale, pos.y + vel.linearY * scale, pos.z + vel.linearZ * scale);
      arr.needsUpdate = true;
    }

    // Remove lines whose entities lost velocity component or were removed
    for (const [id, _line] of this.created.entries()) {
      if (!stillPresent.has(id)) {
        // Check if entity still exists AND has velocity; if not, remove
        const entity = this.world.getEntities().find((en) => en.id === id);
        if (!entity || !entity.getComponent(Velocity)) {
          const handle = this.handles.get(id);
          if (handle) {
            handle.dispose();
            this.handles.delete(id);
          }
          this.created.delete(id);
        }
      } else {
        // Entity present; verify velocity still there
        const entity = this.world.getEntities().find((en) => en.id === id);
        if (entity && !entity.getComponent(Velocity)) {
          const handle = this.handles.get(id);
          if (handle) {
            handle.dispose();
            this.handles.delete(id);
          }
          this.created.delete(id);
        }
      }
    }
  }

  clear(): void {
    // Dispose handles
    for (const handle of this.handles.values()) {
      handle.dispose();
    }
    this.handles.clear();
    this.created.clear();
  }

  dispose(): void {
    this.clear();
  }
}
