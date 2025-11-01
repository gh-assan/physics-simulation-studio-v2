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
  private handles: Map<string, RegistryHandle> = new Map(); // Phase 4.3: registry handles
  private warned: Set<string> = new Set(); // avoid spamming logs (if logger provided later)
  private colors: Map<string, string> = new Map(); // Task17: mass-based coloring cache

  // Test hook (added by Task 17). Returns hex color string if present.
  public __test_getColor = (id: string): string | undefined => this.colors.get(id);

  constructor(
    private readonly renderingContext: RenderingContext,
    private world: ECSWorld
  ) {}

  update(scene: Scene, deltaTime: number): void {
    const entities = this.world.getEntities();
    const { registry, geometry, materials } = this.renderingContext;

    // Fallback: ensure any entities missing meshes are created
    for (const entity of entities) {
      if (this.handles.has(entity.id)) continue;
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);
      const shape = entity.getComponent?.(Shape as any) as Shape | undefined;
      if (!position || !rotation) continue;
      if ((entity as any).__rbGround) continue;

      // Create mesh using registry + geometry + material services
      const geometryType: "cube" | "sphere" = resolveGeometryType(shape);
      const geom = geometryType === "sphere" ? geometry.acquire("sphere", { radius: 0.5 }) : geometry.acquire("box", { width: 1, height: 1, depth: 1 });

      // Create material using MaterialPolicyManager (Phase 5.6: Fix 2D rendering)
      const material = materials.create(
        { kind: "lambert" }, // Lambert material responds to lighting
        { entityId: entity.id, policyName: "default" }
      );

      const mesh = new Mesh(geom, material);
      mesh.position.set(position.x, position.y, position.z);
      mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // Register and add to scene
      const handle = registry.create({ id: entity.id, object: mesh });
      this.handles.set(entity.id, handle);
      scene.add(mesh);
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

      if (!this.handles.has(entity.id)) {
        // Create new mesh
        const shape = entity.getComponent?.(Shape as any) as Shape | undefined;
        const geometryType: "cube" | "sphere" = resolveGeometryType(shape);
        const geom = geometryType === "sphere" ? geometry.acquire("sphere", { radius: 0.5 }) : geometry.acquire("box", { width: 1, height: 1, depth: 1 });

        // Create material using MaterialPolicyManager (Phase 5.6: Fix 2D rendering)
        const material = materials.create(
          { kind: "lambert" }, // Lambert material responds to lighting
          { entityId: entity.id, policyName: "default" }
        );

        const mesh = new Mesh(geom, material);
        mesh.position.set(position.x, position.y, position.z);
        mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const handle = registry.create({ id: entity.id, object: mesh });
        this.handles.set(entity.id, handle);
        scene.add(mesh);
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
      for (const id of this.handles.keys()) {
        if (!entityIds.has(id) && !this.warned.has(id)) {
          this.warned.add(id);
          throw new Error(`RigidBodyRenderer invariant: mesh id ${id} no longer mapped to entity`);
        }
      }
    }
  }

  clear(): void {
    // Dispose all handles
    for (const handle of this.handles.values()) {
      handle.dispose();
    }
    this.handles.clear();
  }

  dispose(): void {
    this.clear();
  }
}
