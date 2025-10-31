import { World as ECSWorld } from "@core/World";
import { IGraphicsManager } from "@interfaces/IGraphicsManager";
import { IRenderer } from "@interfaces/IRenderer";
import type { RegistryHandle } from "@rendering/ObjectRegistryTypes";
import type { RenderingContext } from "@rendering/RenderingContext";
import { BufferAttribute, BufferGeometry, Line, LineBasicMaterial, Scene } from "@rendering/three";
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
  private handles: Map<string, RegistryHandle> = new Map(); // Phase 4.4: registry handles

  // Phase 4.4: Support both RenderingContext (service) and IGraphicsManager (legacy)
  private readonly _renderingContext: RenderingContext | undefined;
  private readonly _graphics: IGraphicsManager | undefined;

  constructor(
    renderingContextOrGraphics: RenderingContext | IGraphicsManager,
    private world: ECSWorld
  ) {
    // Detect which dependency was passed
    if ("registry" in renderingContextOrGraphics) {
      // It's a RenderingContext (has registry property)
      this._renderingContext = renderingContextOrGraphics as RenderingContext;
    } else {
      // It's IGraphicsManager (legacy)
      this._graphics = renderingContextOrGraphics as IGraphicsManager;
    }
  }

  update(scene: Scene, _delta: number): void {
    // Phase 4.4: Delegate to appropriate implementation
    if (this._renderingContext) {
      this._updateServiceMode(scene, _delta);
    } else if (this._graphics) {
      this._updateLegacyMode(scene, _delta);
    }
  }

  /**
   * Service mode: Use RenderingContext (registry)
   */
  private _updateServiceMode(scene: Scene, _delta: number): void {
    if (!this._renderingContext) return;

    const entities = this.world.getEntities();
    const { registry } = this._renderingContext;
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
        const material = new LineBasicMaterial({ color: 0xff0000 });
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

  /**
   * Legacy mode: Use IGraphicsManager (backward compatibility)
   */
  private _updateLegacyMode(scene: Scene, _delta: number): void {
    const entities = this.world.getEntities();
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
        const material = new LineBasicMaterial({ color: 0xff0000 });
        line = new Line(geometry, material);
        line.userData.__velocityVector = e.id;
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
    for (const [id, line] of this.created.entries()) {
      if (!stillPresent.has(id)) {
        const entity = this.world.getEntities().find((en) => en.id === id);
        if (!entity || !entity.getComponent(Velocity)) {
          line.parent?.remove(line);
          this.created.delete(id);
        }
      } else {
        const entity = this.world.getEntities().find((en) => en.id === id);
        if (entity && !entity.getComponent(Velocity)) {
          line.parent?.remove(line);
          this.created.delete(id);
        }
      }
    }
  }

  clear(): void {
    // Phase 4.4: Service mode - dispose handles
    if (this._renderingContext) {
      for (const handle of this.handles.values()) {
        handle.dispose();
      }
      this.handles.clear();
    } else {
      // Legacy mode - manual scene removal
      for (const [, line] of this.created) {
        line.parent?.remove(line);
      }
    }
    this.created.clear();
  }

  dispose(): void {
    this.clear();
  }
}
