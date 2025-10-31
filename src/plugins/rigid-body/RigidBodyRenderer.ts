import { GraphicsManager } from "@core/GraphicsManager";
import { World as ECSWorld } from "@core/World"; // Renamed to avoid conflict with Rapier's World
import { IRenderer } from "@interfaces/IRenderer";
import type { RegistryHandle } from "@rendering/ObjectRegistryTypes";
import type { RenderingContext } from "@rendering/RenderingContext";
import { Mesh, Scene } from "@rendering/three";
import { PhysicsBody } from "./components/PhysicsBody";
import { Position } from "./components/Position";
import { Rotation } from "./components/Rotation";
import { Shape } from "./components/Shape";
import { resolveGeometryType } from "./shapeSupport";

export class RigidBodyRenderer implements IRenderer {
  private created: Set<string> = new Set();
  private handles: Map<string, RegistryHandle> = new Map(); // Phase 4.3: registry handles
  private warned: Set<string> = new Set(); // avoid spamming logs (if logger provided later)
  private colors: Map<string, string> = new Map(); // Task17: mass-based coloring cache

  // Test hook (added by Task 17). Returns hex color string if present.
  public __test_getColor = (id: string): string | undefined => this.colors.get(id);

  // Phase 4.3: Support both GraphicsManager (legacy) and RenderingContext (clean)
  private readonly _renderingContext: RenderingContext | undefined;
  private readonly _graphicsManager: GraphicsManager | undefined;

  constructor(
    renderingContextOrGraphicsManager: RenderingContext | GraphicsManager,
    private world: ECSWorld
  ) {
    // Detect which dependency was passed
    if ("registry" in renderingContextOrGraphicsManager) {
      // It's a RenderingContext (has registry property)
      this._renderingContext = renderingContextOrGraphicsManager as RenderingContext;
    } else {
      // It's a GraphicsManager (legacy)
      this._graphicsManager = renderingContextOrGraphicsManager as GraphicsManager;
    }
  }

  update(scene: Scene, deltaTime: number): void {
    // Phase 4.3: Delegate to appropriate implementation
    if (this._renderingContext) {
      this._updateServiceMode(scene, deltaTime);
    } else if (this._graphicsManager) {
      this._updateLegacyMode(scene, deltaTime);
    }
  }

  /**
   * Service mode: Use RenderingContext (registry, geometry, materials)
   */
  private _updateServiceMode(scene: Scene, deltaTime: number): void {
    if (!this._renderingContext) return;

    const entities = this.world.getEntities();
    const { registry, geometry } = this._renderingContext;

    // Fallback: ensure any entities missing meshes are created
    for (const entity of entities) {
      if (this.created.has(entity.id)) continue;
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);
      const shape = entity.getComponent?.(Shape as any) as Shape | undefined;
      if (!position || !rotation) continue;
      if ((entity as any).__rbGround) continue;

      // Create mesh using registry + geometry service
      const geometryType: "cube" | "sphere" = resolveGeometryType(shape);
      const geom = geometryType === "sphere" ? geometry.acquire("sphere", { radius: 0.5 }) : geometry.acquire("box", { width: 1, height: 1, depth: 1 });

      const mesh = new Mesh(geom);
      mesh.position.set(position.x, position.y, position.z);
      mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);

      // Register and add to scene
      const handle = registry.create({ id: entity.id, object: mesh });
      this.handles.set(entity.id, handle);
      scene.add(mesh);
      this.created.add(entity.id);
    }

    // Task17: Mass-based color gradient (flag RB_MASS_COLORING)
    let massColoring = false;
    if (typeof process !== "undefined" && process?.env?.RB_MASS_COLORING === "1") {
      massColoring = true;
    }
    let minMass = Infinity,
      maxMass = -Infinity;
    if (massColoring) {
      for (const e of entities) {
        const pb: any = e.getComponent?.(PhysicsBody as any);
        if (pb && typeof pb.mass === "number" && isFinite(pb.mass) && pb.mass !== Infinity) {
          if (pb.mass < minMass) minMass = pb.mass;
          if (pb.mass > maxMass) maxMass = pb.mass;
        }
      }
      if (!(maxMass > minMass)) {
        massColoring = false;
      }
    }

    const baseColor = "#aaaaaa";
    function lerp(a: number, b: number, t: number) {
      return a + (b - a) * t;
    }
    function toHex(v: number) {
      return v.toString(16).padStart(2, "0");
    }
    function gradient(t: number) {
      const r = Math.round(lerp(128, 255, t));
      const g = Math.round(lerp(170, 120, t));
      const b = Math.round(lerp(255, 60, t));
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }

    for (const entity of entities) {
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);
      if (!position || !rotation) continue;
      if ((entity as any).__rbGround) continue;

      // Derive color
      if (massColoring) {
        const pb: any = (entity as any).getComponent?.(PhysicsBody as any);
        if (pb && typeof pb.mass === "number" && isFinite(pb.mass) && pb.mass !== Infinity) {
          const norm = (pb.mass - minMass) / (maxMass - minMass);
          this.colors.set(entity.id, gradient(Math.min(1, Math.max(0, norm))));
        } else {
          this.colors.set(entity.id, baseColor);
        }
      } else if (!this.colors.has(entity.id)) {
        this.colors.set(entity.id, baseColor);
      }

      if (!this.created.has(entity.id)) {
        // Create new mesh
        const shape = entity.getComponent?.(Shape as any) as Shape | undefined;
        const geometryType: "cube" | "sphere" = resolveGeometryType(shape);
        const geom = geometryType === "sphere" ? geometry.acquire("sphere", { radius: 0.5 }) : geometry.acquire("box", { width: 1, height: 1, depth: 1 });

        const mesh = new Mesh(geom);
        mesh.position.set(position.x, position.y, position.z);
        mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);

        const handle = registry.create({ id: entity.id, object: mesh });
        this.handles.set(entity.id, handle);
        scene.add(mesh);
        this.created.add(entity.id);
      } else {
        // Update existing mesh
        const obj = registry.get(entity.id);
        if (obj) {
          obj.position.set(position.x, position.y, position.z);
          obj.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
        }
      }
    }

    // Invariant check (test mode)
    if (typeof process !== "undefined" && process?.env?.NODE_ENV === "test") {
      const entityIds = new Set(entities.map((e) => e.id));
      for (const id of this.created) {
        if (!entityIds.has(id) && !this.warned.has(id)) {
          this.warned.add(id);
          throw new Error(`RigidBodyRenderer invariant: mesh id ${id} no longer mapped to entity`);
        }
      }
    }
  }

  /**
   * Legacy mode: Use GraphicsManager (backward compatibility)
   */
  private _updateLegacyMode(scene: Scene, deltaTime: number): void {
    if (!this._graphicsManager) return;

    const entities = this.world.getEntities();

    // Fallback: ensure any entities missing meshes are created
    for (const entity of entities) {
      if (this.created.has(entity.id)) continue;
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);
      const shape = entity.getComponent?.(Shape as any) as Shape | undefined;
      if (!position || !rotation) continue;
      if ((entity as any).__rbGround) continue;
      const geometryType: "cube" | "sphere" = resolveGeometryType(shape);
      this._graphicsManager.addMesh(entity.id, { x: position.x, y: position.y, z: position.z }, { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w }, geometryType);
      this.created.add(entity.id);
    }

    // Task17: Mass-based color gradient
    let massColoring = false;
    if (typeof process !== "undefined" && process?.env?.RB_MASS_COLORING === "1") {
      massColoring = true;
    }
    let minMass = Infinity,
      maxMass = -Infinity;
    if (massColoring) {
      for (const e of entities) {
        const pb: any = e.getComponent?.(PhysicsBody as any);
        if (pb && typeof pb.mass === "number" && isFinite(pb.mass) && pb.mass !== Infinity) {
          if (pb.mass < minMass) minMass = pb.mass;
          if (pb.mass > maxMass) maxMass = pb.mass;
        }
      }
      if (!(maxMass > minMass)) {
        massColoring = false;
      }
    }

    const baseColor = "#aaaaaa";
    function lerp(a: number, b: number, t: number) {
      return a + (b - a) * t;
    }
    function toHex(v: number) {
      return v.toString(16).padStart(2, "0");
    }
    function gradient(t: number) {
      const r = Math.round(lerp(128, 255, t));
      const g = Math.round(lerp(170, 120, t));
      const b = Math.round(lerp(255, 60, t));
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }

    for (const entity of entities) {
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);
      if (!position || !rotation) continue;
      if ((entity as any).__rbGround) continue;

      // Derive color
      if (massColoring) {
        const pb: any = (entity as any).getComponent?.(PhysicsBody as any);
        if (pb && typeof pb.mass === "number" && isFinite(pb.mass) && pb.mass !== Infinity) {
          const norm = (pb.mass - minMass) / (maxMass - minMass);
          this.colors.set(entity.id, gradient(Math.min(1, Math.max(0, norm))));
        } else {
          this.colors.set(entity.id, baseColor);
        }
      } else if (!this.colors.has(entity.id)) {
        this.colors.set(entity.id, baseColor);
      }

      if (!this.created.has(entity.id)) {
        const shape = entity.getComponent?.(Shape as any) as Shape | undefined;
        const geometryType: "cube" | "sphere" = resolveGeometryType(shape);
        this._graphicsManager.addMesh(entity.id, { x: position.x, y: position.y, z: position.z }, { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w }, geometryType);
        this.created.add(entity.id);
      } else {
        this._graphicsManager.updateMesh(entity.id, { x: position.x, y: position.y, z: position.z }, { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w });
      }
    }

    // Invariant check (test mode)
    if (typeof process !== "undefined" && process?.env?.NODE_ENV === "test") {
      const entityIds = new Set(entities.map((e) => e.id));
      for (const id of this.created) {
        if (!entityIds.has(id) && !this.warned.has(id)) {
          this.warned.add(id);
          throw new Error(`RigidBodyRenderer invariant: mesh id ${id} no longer mapped to entity`);
        }
      }
    }
  }

  clear(): void {
    if (this._renderingContext) {
      // Service mode: dispose all handles
      for (const handle of this.handles.values()) {
        handle.dispose();
      }
      this.handles.clear();
      this.created.clear();
    } else if (this._graphicsManager) {
      // Legacy mode: use GraphicsManager
      const entities = this.world.getEntities();
      for (const entity of entities) {
        if (this.created.has(entity.id)) {
          this._graphicsManager.removeMesh(entity.id);
          this.created.delete(entity.id);
        }
      }
    }
  }

  dispose(): void {
    this.clear();
    // Any other cleanup if necessary
  }
}
