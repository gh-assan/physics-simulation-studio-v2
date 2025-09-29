import RAPIER from "@dimforge/rapier3d-compat";
import { Shape } from "./components/Shape";

/**
 * Resolve graphics geometry type from a Shape component.
 * Centralized to avoid spreading switch statements across renderer & creation service.
 */
export function resolveGeometryType(
  shape: Shape | undefined,
): "cube" | "sphere" {
  return shape?.kind === "sphere" ? "sphere" : "cube";
}

/**
 * Build a Rapier collider descriptor from a Shape.
 * (Cylinder retained for forward compatibility even if not yet rendered.)
 */
export function buildColliderDesc(shape: Shape): any {
  switch (shape.kind) {
    case "cube": {
      const size = shape.size || { x: 1, y: 1, z: 1 };
      const hx = (size.x || 1) / 2;
      const hy = (size.y || 1) / 2;
      const hz = (size.z || 1) / 2;
      return RAPIER.ColliderDesc.cuboid(hx, hy, hz);
    }
    case "sphere": {
      const r = shape.radius ?? 0.5;
      return RAPIER.ColliderDesc.ball(r);
    }
    case "cylinder": {
      const r = shape.radius ?? 0.5;
      const h = shape.height ?? 1;
      return RAPIER.ColliderDesc.cylinder(h / 2, r);
    }
    default:
      return undefined;
  }
}
