import { GraphicsManager } from "@core/GraphicsManager";
import { World as ECSWorld } from "@core/World"; // Renamed to avoid conflict with Rapier's World
import { World as RapierWorld } from "@dimforge/rapier3d-compat";
import { IRenderer } from "@interfaces/IRenderer";
import * as THREE from "three";
import { PhysicsBody } from "./components/PhysicsBody";
import { Position } from "./components/Position";
import { Rotation } from "./components/Rotation";
import { Shape } from "./components/Shape";
import { resolveGeometryType } from "./shapeSupport";

export class RigidBodyRenderer implements IRenderer {
  private created: Set<string> = new Set();
  private warned: Set<string> = new Set(); // avoid spamming logs (if logger provided later)
  private colors: Map<string, string> = new Map(); // Task17: mass-based coloring cache

  // Test hook (added by Task 17). Returns hex color string if present.
  public __test_getColor = (id: string): string | undefined =>
    this.colors.get(id);

  constructor(
    private graphicsManager: GraphicsManager,
    private world: ECSWorld,
  ) {}

  update(
    rapierWorld: RapierWorld,
    scene: THREE.Scene,
    deltaTime: number,
  ): void {
    const entities = this.world.getEntities();

    // Fallback: ensure any entities missing meshes are created (addresses studio tests that
    // rely on meshes existing immediately after buildScene('tower') without an explicit prior update cycle)
    for (const entity of entities) {
      if (this.created.has(entity.id)) continue;
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);
      const shape = entity.getComponent?.(Shape as any) as Shape | undefined;
      if (!position || !rotation) continue;
      if ((entity as any).__rbGround) continue;
      // Determine geometry type from Shape (defaults to cube for backward compatibility)
      const geometryType: "cube" | "sphere" = resolveGeometryType(shape);
      this.graphicsManager.addMesh(
        entity.id,
        { x: position.x, y: position.y, z: position.z },
        { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
        geometryType,
      );
      this.created.add(entity.id);
    }

    // Task17: Mass-based color gradient (flag RB_MASS_COLORING)
    let massColoring = false;
    if (
      typeof process !== "undefined" &&
      process?.env?.RB_MASS_COLORING === "1"
    ) {
      massColoring = true;
    }
    let minMass = Infinity,
      maxMass = -Infinity;
    if (massColoring) {
      for (const e of entities) {
        const pb: any = e.getComponent?.(PhysicsBody as any);
        if (
          pb &&
          typeof pb.mass === "number" &&
          isFinite(pb.mass) &&
          pb.mass !== Infinity
        ) {
          if (pb.mass < minMass) minMass = pb.mass;
          if (pb.mass > maxMass) maxMass = pb.mass;
        }
      }
      if (!(maxMass > minMass)) {
        // Fallback to disable if insufficient variance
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
      // Low mass: light blue (128,170,255), High mass: orange (255,120,60)
      const r = Math.round(lerp(128, 255, t));
      const g = Math.round(lerp(170, 120, t));
      const b = Math.round(lerp(255, 60, t));
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }
    for (const entity of entities) {
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);
      if (!position || !rotation) continue;

      // Skip ground plane (tagged) from standard cube rendering to avoid center green cube clutter
      if ((entity as any).__rbGround) continue;

      // Derive color (store even if mesh already created so tests can inspect)
      if (massColoring) {
        const pb: any = (entity as any).getComponent?.(PhysicsBody as any);
        if (
          pb &&
          typeof pb.mass === "number" &&
          isFinite(pb.mass) &&
          pb.mass !== Infinity
        ) {
          const norm = (pb.mass - minMass) / (maxMass - minMass);
          this.colors.set(entity.id, gradient(Math.min(1, Math.max(0, norm))));
        } else {
          this.colors.set(entity.id, baseColor);
        }
      } else if (!this.colors.has(entity.id)) {
        this.colors.set(entity.id, baseColor);
      }

      if (!this.created.has(entity.id)) {
        // Guard: ensure addMesh only runs once per id
        const shape = entity.getComponent?.(Shape as any) as Shape | undefined;
        const geometryType: "cube" | "sphere" = resolveGeometryType(shape);
        this.graphicsManager.addMesh(
          entity.id,
          { x: position.x, y: position.y, z: position.z },
          { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
          geometryType,
        );
        this.created.add(entity.id);
      } else {
        this.graphicsManager.updateMesh(
          entity.id,
          { x: position.x, y: position.y, z: position.z },
          { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
        );
      }
    }

    // Optional invariant (test mode): size(created) should never exceed entity count
    if (typeof process !== "undefined" && process?.env?.NODE_ENV === "test") {
      const entityIds = new Set(entities.map((e) => e.id));
      for (const id of this.created) {
        if (!entityIds.has(id) && !this.warned.has(id)) {
          // dangling mesh id (would represent duplication or stale)
          this.warned.add(id);
          throw new Error(
            `RigidBodyRenderer invariant: mesh id ${id} no longer mapped to entity`,
          );
        }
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
