import type * as THREE from "three";

/**
 * 3D vector representation for transforms
 */
export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Quaternion representation for rotations
 */
export interface Quaternion {
  x: number;
  y: number;
  z: number;
  w: number;
}

/**
 * RGB color representation (0-1 range)
 */
export interface Color {
  r: number;
  g: number;
  b: number;
}

/**
 * Options for creating an instance batch
 */
export interface InstanceBatchOptions {
  /** Optional custom ID for the batch. If not provided, a unique ID will be generated. */
  id?: string;

  /** Geometry to use for all instances in this batch */
  geometry: THREE.BufferGeometry;

  /** Material to use for all instances in this batch */
  material: THREE.Material;

  /** Maximum number of instances this batch can hold */
  capacity: number;

  /** Whether instances should be frustum culled (default: true) */
  frustumCulled?: boolean;

  /** Whether instances cast shadows (default: false) */
  castShadow?: boolean;

  /** Whether instances receive shadows (default: false) */
  receiveShadow?: boolean;
}

/**
 * Represents a batch of instances rendered as a single InstancedMesh
 */
export interface InstanceBatch {
  /** Unique identifier for this batch */
  readonly id: string;

  /** The underlying THREE.js InstancedMesh */
  readonly mesh: THREE.InstancedMesh;

  /**
   * Set transform for a specific instance
   * @param index - Instance index (0 to capacity-1)
   * @param position - Position vector
   * @param rotation - Rotation quaternion
   * @param scale - Scale vector (defaults to (1,1,1) if not provided)
   */
  setTransform(index: number, position: Vector3, rotation: Quaternion, scale?: Vector3): void;

  /**
   * Set visibility for a specific instance
   * @param index - Instance index (0 to capacity-1)
   * @param visible - Whether the instance should be visible
   */
  setVisibility(index: number, visible: boolean): void;

  /**
   * Set color for a specific instance
   * @param index - Instance index (0 to capacity-1)
   * @param color - RGB color (0-1 range)
   */
  setColor(index: number, color: Color): void;

  /**
   * Commit all pending changes to GPU
   * Call this after setting transforms, colors, or visibility to upload to GPU
   */
  commit(): void;

  /**
   * Expand the batch capacity
   * @param newCapacity - New capacity (must be greater than current capacity)
   */
  expand(newCapacity: number): void;

  /**
   * Dispose this batch and free GPU resources
   */
  dispose(): void;
}

/**
 * Statistics about instancing service usage
 */
export interface InstancingStats {
  /** Total number of batches */
  batchCount: number;

  /** Total number of instances across all batches */
  totalInstances: number;
}

/**
 * Service for managing instanced rendering batches
 *
 * Provides efficient rendering of multiple identical objects using THREE.js InstancedMesh.
 * Each batch shares a single geometry and material, with per-instance transforms and colors.
 */
export interface IInstancingService {
  /**
   * Create a new instance batch
   * @param options - Batch configuration options
   * @returns The created batch
   * @throws If capacity is invalid, geometry/material are null, or ID already exists
   */
  createBatch(options: InstanceBatchOptions): InstanceBatch;

  /**
   * Retrieve a batch by ID
   * @param id - Batch ID
   * @returns The batch, or undefined if not found
   * @throws If service has been disposed
   */
  getBatch(id: string): InstanceBatch | undefined;

  /**
   * Get all batch IDs
   * @returns Array of batch IDs
   * @throws If service has been disposed
   */
  getBatchIds(): string[];

  /**
   * Remove and dispose a batch
   * @param id - Batch ID to remove
   * @throws If service has been disposed
   */
  removeBatch(id: string): void;

  /**
   * Get statistics about all batches
   * @returns Instancing statistics
   */
  getStats(): InstancingStats;

  /**
   * Dispose all batches and free resources
   */
  dispose(): void;
}
