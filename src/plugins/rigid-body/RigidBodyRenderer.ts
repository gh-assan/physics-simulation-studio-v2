import { Entity } from "@core/Entity";
import { BaseRenderer, syncMeshToTransform } from "@core/plugin-helpers/renderers";
import { Mesh, Scene } from "@rendering/three";
import { PhysicsBody } from "./components/PhysicsBody";
import { Position } from "./components/Position";
import { Rotation } from "./components/Rotation";
import { Shape } from "./components/Shape";
import { resolveGeometryType } from "./shapeSupport";

const DEFAULT_COLOR = "#aaaaaa";
const MASS_GRADIENT = {
  LOW_R: 128,
  HIGH_R: 255,
  LOW_G: 170,
  HIGH_G: 120,
  LOW_B: 255,
  HIGH_B: 60,
} as const;

export class RigidBodyRenderer extends BaseRenderer {
  private colors: Map<string, string> = new Map();
  private massColoringEnabled = false;

  public setMassColoringEnabled(enabled: boolean): void {
    if (this.massColoringEnabled === enabled) return;
    this.massColoringEnabled = enabled;
    this.updateMassBasedColors();
  }

  public __test_getColor = (id: string): string | undefined => this.colors.get(id);

  protected shouldRenderEntity(entity: Entity): boolean {
    const hasComponents = entity.hasComponent(Position) && entity.hasComponent(Rotation);
    const isGround = (entity as any).__rbGround;
    return hasComponents && !isGround;
  }

  protected createMeshForEntity(entity: Entity): Mesh {
    const position = entity.getComponent(Position)!;
    const rotation = entity.getComponent(Rotation)!;
    const shape = (entity as any).getComponent?.(Shape as any) as Shape | undefined;

    const geometryType: "cube" | "sphere" = resolveGeometryType(shape);

    const geom =
      geometryType === "sphere"
        ? this.ctx.geometry.acquire("sphere", { radius: shape?.radius ?? 0.5 })
        : this.ctx.geometry.acquire("box", {
            width: shape?.size?.x ?? 1,
            height: shape?.size?.y ?? 1,
            depth: shape?.size?.z ?? 1,
          });

    const material = this.ctx.materials.create({ kind: "lambert" }, { entityId: entity.id, policyName: "default" });

    const mesh = new Mesh(geom, material);
    mesh.position.set(position.x, position.y, position.z);
    mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    return mesh;
  }

  protected updateMesh(entity: Entity, mesh: Mesh): void {
    const position = entity.getComponent(Position)!;
    const rotation = entity.getComponent(Rotation)!;
    syncMeshToTransform(mesh, position, rotation);
  }

  protected onBeforeCreateMesh(entity: Entity): void {
    this.ensureEntityColor(entity);
  }

  update(scene: Scene, deltaTime: number): void {
    if (this.massColoringEnabled) {
      this.updateMassBasedColors();
    } else {
      this.ensureAllDefaultColors();
    }

    super.update(scene, deltaTime);
  }

  private updateMassBasedColors(): void {
    const entities = this.world.getEntities();
    let minMass = Infinity;
    let maxMass = -Infinity;
    const masses: Array<{ entity: Entity; mass: number }> = [];

    for (const entity of entities) {
      const pb = entity.getComponent(PhysicsBody);
      if (pb && typeof pb.mass === "number" && isFinite(pb.mass) && pb.mass !== Infinity) {
        masses.push({ entity, mass: pb.mass });
        if (pb.mass < minMass) minMass = pb.mass;
        if (pb.mass > maxMass) maxMass = pb.mass;
      } else {
        this.colors.set(entity.id, DEFAULT_COLOR);
      }
    }

    if (maxMass > minMass) {
      for (const { entity, mass } of masses) {
        const norm = (mass - minMass) / (maxMass - minMass);
        this.colors.set(entity.id, this.gradient(Math.min(1, Math.max(0, norm))));
      }
    } else {
      this.ensureAllDefaultColors();
    }
  }

  private ensureAllDefaultColors(): void {
    const entities = this.world.getEntities();
    for (const entity of entities) {
      this.ensureEntityColor(entity);
    }
  }

  private ensureEntityColor(entity: Entity): void {
    if (!this.colors.has(entity.id)) {
      this.colors.set(entity.id, DEFAULT_COLOR);
    }
  }

  private gradient(t: number): string {
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const toHex = (v: number) => v.toString(16).padStart(2, "0");

    const r = Math.round(lerp(MASS_GRADIENT.LOW_R, MASS_GRADIENT.HIGH_R, t));
    const g = Math.round(lerp(MASS_GRADIENT.LOW_G, MASS_GRADIENT.HIGH_G, t));
    const b = Math.round(lerp(MASS_GRADIENT.LOW_B, MASS_GRADIENT.HIGH_B, t));

    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }
}
