import type * as THREE from "three";

/**
 * Factory interface for creating plugin-specific geometry and materials
 * Used by RenderingContext ObjectRegistry for geometry creation.
 */
export interface IMeshFactory {
  /**
   * Create a 3D object for the given entity kind and parameters
   * @param kind Generic entity kind (replaces shape enum)
   * @param parameters Plugin-specific creation parameters
   * @returns Created THREE.Object3D or null if kind not supported
   */
  createMesh(kind: string, parameters: Record<string, unknown>): THREE.Object3D | null;

  /**
   * Get supported entity kinds for this factory
   * @returns Array of supported kind identifiers
   */
  getSupportedKinds(): string[];

  /**
   * Update existing mesh based on parameter changes
   * @param mesh Existing THREE.Object3D
   * @param parameters Updated parameters
   * @returns Whether update was successful
   */
  updateMesh(mesh: THREE.Object3D, parameters: Record<string, unknown>): boolean;

  /**
   * Cleanup resources when mesh is removed
   * @param mesh THREE.Object3D being removed
   */
  disposeMesh(mesh: THREE.Object3D): void;

  /**
   * Factory identifier for debugging
   */
  readonly factoryId: string;
}
