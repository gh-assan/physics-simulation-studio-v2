/**
 * @file GeometryPoolTypes.ts
 * @description Type definitions for Geometry Pool system
 *
 * The Geometry Pool system prevents geometry recreation and memory leaks by
 * reusing released geometries from a pool. Critical for scenes with many
 * short-lived objects.
 *
 * Phase: 32 Task, Phase 2.B
 */

import type * as THREE from "three";

/**
 * Geometry type identifiers for built-in geometries.
 */
export type GeometryType = "box" | "sphere" | "cylinder" | string;

/**
 * Parameters for creating geometries.
 * Structure varies by geometry type.
 */
export interface GeometryParams {
  // Box parameters
  width?: number;
  height?: number;
  depth?: number;

  // Sphere parameters
  radius?: number;
  widthSegments?: number;
  heightSegments?: number;

  // Cylinder parameters
  radiusTop?: number;
  radiusBottom?: number;
  radialSegments?: number;

  // Custom parameters (passed to factory)
  [key: string]: unknown;
}

/**
 * Factory function for creating custom geometries.
 *
 * @param params - Geometry parameters
 * @returns Three.js BufferGeometry
 */
export type GeometryFactory = (params: GeometryParams) => THREE.BufferGeometry;

/**
 * Options for factory registration.
 */
export interface FactoryRegistrationOptions {
  /** Allow overriding existing factory */
  override?: boolean;
}

/**
 * Pool statistics for a geometry type.
 */
export interface GeometryPoolStats {
  /** Number of geometries currently in use */
  active: number;

  /** Number of geometries available in pool */
  pooled: number;
}

/**
 * Configuration options for GeometryPoolManager.
 */
export interface GeometryPoolOptions {
  /**
   * Maximum number of geometries to keep in pool per type.
   * When exceeded, oldest geometries are disposed.
   * @default Infinity (unlimited)
   */
  maxPoolSize?: number;

  /**
   * Enable automatic disposal of unused pooled geometries.
   * @default false
   */
  autoDispose?: boolean;

  /**
   * Time in milliseconds before disposing unused geometries.
   * Only applies if autoDispose is true.
   * @default 60000 (1 minute)
   */
  disposeThresholdMs?: number;
}

/**
 * Internal tracking data for a geometry in the pool.
 */
export interface GeometryTrackingData {
  /** The geometry instance */
  geometry: THREE.BufferGeometry;

  /** Geometry type identifier */
  type: GeometryType;

  /** Timestamp when geometry was released to pool */
  pooledAt?: number;

  /** Whether geometry is currently active (acquired) */
  active: boolean;
}

/**
 * Geometry Pool Manager interface.
 * Manages geometry lifecycle, pooling, and disposal.
 */
export interface IGeometryPoolManager {
  /**
   * Acquire a geometry from the pool or create new.
   *
   * @param type - Geometry type identifier
   * @param params - Geometry parameters
   * @returns BufferGeometry instance
   * @throws Error if geometry type not registered or manager disposed
   */
  acquire(type: GeometryType, params: GeometryParams): THREE.BufferGeometry;

  /**
   * Release a geometry back to the pool for reuse.
   * If pool is full, geometry will be disposed.
   *
   * @param geometry - Geometry to release
   */
  release(geometry: THREE.BufferGeometry): void;

  /**
   * Register a custom geometry factory.
   *
   * @param type - Unique type identifier
   * @param factory - Factory function
   * @param options - Registration options
   * @throws Error if type already registered without override flag
   */
  registerFactory(type: GeometryType, factory: GeometryFactory, options?: FactoryRegistrationOptions): void;

  /**
   * Get pool statistics for all geometry types.
   *
   * @returns Map of type to statistics
   */
  getPoolStats(): Record<GeometryType, GeometryPoolStats>;

  /**
   * Dispose of all geometries and cleanup resources.
   * Manager cannot be used after disposal.
   */
  dispose(): void;
}
