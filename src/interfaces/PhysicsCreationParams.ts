import { World } from "@core/World";

/**
 * Shared param contract for physics-enabled primitive creation.
 * Centralizes common fields to reduce duplication in services & UI spawning.
 */
export interface PhysicsCreationParamsBase {
  shape: "cube" | "sphere" | "cylinder";
  size?: any;
  radius?: number;
  height?: number;
  spawnCount?: number;
  mass: number;
  friction: number;
  restitution: number;
  linearDamping?: number;
  angularDamping?: number;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number; w: number };
  world: World;
}
