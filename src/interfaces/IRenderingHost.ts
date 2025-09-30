import type * as THREE from "three";

/**
 * Minimal rendering host interface
 * Extracted subset from GraphicsManager focused on scene management
 */
export interface IRenderingHost {
  /**
   * Get the Three.js scene
   */
  getScene(): THREE.Scene;

  /**
   * Get the camera
   */
  getCamera(): THREE.Camera;

  /**
   * Add a 3D object to the scene
   * @param id Unique identifier for the object
   * @param object THREE.Object3D to add
   */
  addObject(id: string, object: THREE.Object3D): void;

  /**
   * Remove object from scene
   * @param id Object identifier
   */
  removeObject(id: string): void;

  /**
   * Get object by ID
   * @param id Object identifier
   * @returns The THREE.Object3D or null if not found
   */
  getObject(id: string): THREE.Object3D | null;

  /**
   * Update object transform
   * @param id Object identifier
   * @param position New position
   * @param rotation New rotation (Euler or Quaternion)
   */
  setTransform(id: string, position: THREE.Vector3, rotation: THREE.Euler | THREE.Quaternion): void;

  /**
   * Ensure core scene infrastructure is present (lights, etc.)
   */
  ensureInfrastructure(): void;

  /**
   * Clear all objects (but preserve infrastructure)
   */
  clearObjects(): void;

  /**
   * Get all object IDs currently in the scene
   */
  getObjectIds(): string[];

  /**
   * Render a frame
   */
  render(): void;

  /**
   * Transitional geometry helpers (bridge for existing plugin renderers expecting GraphicsManager).
   * These will be removed once geometry creation is fully delegated via factories.
   */
  addMesh(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }, geometryType: "cube" | "sphere"): void;
  // biome-ignore format: keep signature single-line for consistency with implementation
  updateMesh(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }): void;
  removeMesh(id: string): void;
}
