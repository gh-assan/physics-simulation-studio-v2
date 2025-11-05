import type { Mesh } from "@rendering/three";

/**
 * Transform Sync Utilities
 *
 * Common operations for synchronizing mesh transforms with ECS components.
 * Eliminates repetitive `.set()` calls and type casting.
 *
 * @module @core/plugin-helpers/renderers/transforms
 */

/** Position component shape (duck-typed for flexibility) */
export interface PositionLike {
  x: number;
  y: number;
  z: number;
}

/** Rotation component shape (quaternion) */
export interface RotationLike {
  x: number;
  y: number;
  z: number;
  w: number;
}

/**
 * Sync mesh position to component.
 *
 * @param mesh - Three.js mesh to update
 * @param position - Position component with x, y, z
 *
 * @example
 * ```typescript
 * const position = entity.getComponent(Position)!;
 * syncMeshToPosition(mesh, position);
 * ```
 */
export function syncMeshToPosition(mesh: Mesh, position: PositionLike): void {
  mesh.position.set(position.x, position.y, position.z);
}

/**
 * Sync mesh rotation to component (quaternion).
 *
 * @param mesh - Three.js mesh to update
 * @param rotation - Rotation component with x, y, z, w (quaternion)
 *
 * @example
 * ```typescript
 * const rotation = entity.getComponent(Rotation)!;
 * syncMeshToRotation(mesh, rotation);
 * ```
 */
export function syncMeshToRotation(mesh: Mesh, rotation: RotationLike): void {
  mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
}

/**
 * Sync mesh position and rotation in one call.
 * Slightly more efficient than calling both functions.
 *
 * @param mesh - Three.js mesh to update
 * @param position - Position component
 * @param rotation - Rotation component
 *
 * @example
 * ```typescript
 * const position = entity.getComponent(Position)!;
 * const rotation = entity.getComponent(Rotation)!;
 * syncMeshToTransform(mesh, position, rotation);
 * ```
 */
export function syncMeshToTransform(mesh: Mesh, position: PositionLike, rotation: RotationLike): void {
  mesh.position.set(position.x, position.y, position.z);
  mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
}

/**
 * Scale mesh uniformly.
 *
 * @param mesh - Three.js mesh to update
 * @param scale - Uniform scale factor
 *
 * @example
 * ```typescript
 * syncMeshToScale(mesh, 2.0); // Double size
 * ```
 */
export function syncMeshToScale(mesh: Mesh, scale: number): void {
  mesh.scale.set(scale, scale, scale);
}

/**
 * Scale mesh non-uniformly.
 *
 * @param mesh - Three.js mesh to update
 * @param scale - Scale component with x, y, z
 *
 * @example
 * ```typescript
 * const scale = { x: 1, y: 2, z: 1 }; // Stretch on Y axis
 * syncMeshToScaleVector(mesh, scale);
 * ```
 */
export function syncMeshToScaleVector(mesh: Mesh, scale: PositionLike): void {
  mesh.scale.set(scale.x, scale.y, scale.z);
}
