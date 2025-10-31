/**
 * @file GeometryPoolManager.ts
 * @description Geometry pooling manager for efficient geometry reuse
 *
 * Prevents geometry recreation and memory leaks by maintaining pools of
 * released geometries for reuse. Supports custom factories, size limits,
 * and automatic disposal of unused geometries.
 *
 * Phase: 32 Task, Phase 2.B
 */

import * as THREE from "three";
import type {
  FactoryRegistrationOptions,
  GeometryFactory,
  GeometryParams,
  GeometryPoolOptions,
  GeometryPoolStats,
  GeometryTrackingData,
  GeometryType,
  IGeometryPoolManager,
} from "./GeometryPoolTypes";

/**
 * Default options for geometry pooling.
 */
const DEFAULT_OPTIONS: Required<GeometryPoolOptions> = {
  maxPoolSize: Number.POSITIVE_INFINITY,
  autoDispose: false,
  disposeThresholdMs: 60000, // 1 minute
};

/**
 * Geometry Pool Manager
 *
 * Manages geometry lifecycle with pooling and reuse to prevent memory leaks
 * and reduce geometry recreation overhead.
 *
 * Features:
 * - Pool-based reuse (LIFO strategy)
 * - Custom geometry factories
 * - Per-type pool size limits
 * - Time-based auto-disposal of unused geometries
 * - Comprehensive statistics tracking
 *
 * @example
 * ```typescript
 * const pool = new GeometryPoolManager({ maxPoolSize: 10 });
 *
 * // Acquire geometry
 * const box = pool.acquire('box', { width: 1, height: 1, depth: 1 });
 * const mesh = new THREE.Mesh(box, material);
 *
 * // Later, release back to pool
 * pool.release(mesh.geometry);
 * mesh.geometry = null;
 *
 * // Reacquire reuses pooled geometry
 * const box2 = pool.acquire('box', { width: 1, height: 1, depth: 1 });
 * // box2 === box (same instance)
 * ```
 */
export class GeometryPoolManager implements IGeometryPoolManager {
  /** Configuration options */
  private readonly _options: Required<GeometryPoolOptions>;

  /** Geometry factories by type */
  private readonly _factories: Map<GeometryType, GeometryFactory> = new Map();

  /** Pooled geometries by type (LIFO stacks) */
  private readonly _pools: Map<GeometryType, THREE.BufferGeometry[]> = new Map();

  /** Active geometries by type */
  private readonly _active: Map<GeometryType, Set<THREE.BufferGeometry>> = new Map();

  /** Geometry metadata (for tracking) */
  private readonly _tracking: WeakMap<THREE.BufferGeometry, GeometryTrackingData> = new WeakMap();

  /** Timer IDs for auto-disposal */
  private readonly _disposeTimers: Map<THREE.BufferGeometry, number> = new Map();

  /** Disposed flag */
  private _isDisposed = false;

  constructor(options?: GeometryPoolOptions) {
    this._options = { ...DEFAULT_OPTIONS, ...options };

    // Validate options
    if (this._options.maxPoolSize < 0) {
      throw new Error("maxPoolSize must be positive or Infinity");
    }

    if (this._options.disposeThresholdMs < 0) {
      throw new Error("disposeThresholdMs must be positive");
    }

    // Register built-in geometry factories
    this._registerBuiltInFactories();
  }

  // ================================
  // Public API
  // ================================

  /**
   * Acquire a geometry from the pool or create new.
   *
   * Reuses pooled geometry if available, otherwise creates new using factory.
   *
   * @param type - Geometry type identifier
   * @param params - Geometry parameters (passed to factory if creating new)
   * @returns BufferGeometry instance
   * @throws Error if type not registered or manager disposed
   */
  acquire(type: GeometryType, params: GeometryParams): THREE.BufferGeometry {
    this._checkDisposed();

    const factory = this._factories.get(type);
    if (!factory) {
      throw new Error(`Unknown geometry type: "${type}"`);
    }

    // Try to reuse from pool
    const pool = this._pools.get(type);
    if (pool && pool.length > 0) {
      const geometry = pool.pop()!;

      // Cancel auto-dispose timer if exists
      this._cancelDisposeTimer(geometry);

      // Move from pooled to active
      this._markActive(type, geometry);

      return geometry;
    }

    // Create new geometry
    const geometry = factory(params || {});

    // Track and mark as active
    this._tracking.set(geometry, {
      geometry,
      type,
      active: true,
    });

    this._markActive(type, geometry);

    return geometry;
  }

  /**
   * Release a geometry back to the pool for reuse.
   *
   * If pool is full (maxPoolSize reached), geometry will be disposed immediately.
   * If autoDispose enabled, starts timer for automatic disposal.
   *
   * @param geometry - Geometry to release (can be null/undefined, no-op)
   */
  release(geometry: THREE.BufferGeometry): void {
    if (!geometry) return;

    this._checkDisposed();

    const trackingData = this._tracking.get(geometry);
    if (!trackingData) {
      // Not from this pool, ignore
      return;
    }

    const { type } = trackingData;

    // Remove from active set
    const activeSet = this._active.get(type);
    if (activeSet) {
      activeSet.delete(geometry);
    }

    // Check if we can pool it
    const pool = this._getOrCreatePool(type);
    const maxSize = this._options.maxPoolSize;

    if (pool.length >= maxSize) {
      // Pool full, dispose immediately
      this._disposeGeometry(geometry);
      return;
    }

    // Add to pool
    pool.push(geometry);
    trackingData.active = false;
    trackingData.pooledAt = Date.now();

    // Start auto-dispose timer if enabled
    if (this._options.autoDispose) {
      this._startDisposeTimer(geometry);
    }
  }

  /**
   * Register a custom geometry factory.
   *
   * @param type - Unique type identifier
   * @param factory - Factory function
   * @param options - Registration options
   * @throws Error if type already registered without override flag
   */
  registerFactory(type: GeometryType, factory: GeometryFactory, options?: FactoryRegistrationOptions): void {
    this._checkDisposed();

    if (this._factories.has(type) && !options?.override) {
      throw new Error(`Geometry factory "${type}" is already registered`);
    }

    this._factories.set(type, factory);
  }

  /**
   * Get pool statistics for all geometry types.
   *
   * @returns Map of type to statistics (active/pooled counts)
   */
  getPoolStats(): Record<GeometryType, GeometryPoolStats> {
    const stats: Record<GeometryType, GeometryPoolStats> = {};

    // Collect all known types
    const allTypes = new Set<GeometryType>([...this._pools.keys(), ...this._active.keys()]);

    for (const type of allTypes) {
      const pool = this._pools.get(type) || [];
      const activeSet = this._active.get(type);

      stats[type] = {
        active: activeSet ? activeSet.size : 0,
        pooled: pool.length,
      };
    }

    return stats;
  }

  /**
   * Dispose of all geometries and cleanup resources.
   *
   * Disposes all active and pooled geometries, clears all pools,
   * cancels auto-dispose timers. Manager cannot be used after disposal.
   */
  dispose(): void {
    if (this._isDisposed) return;

    // Dispose all active geometries
    for (const activeSet of this._active.values()) {
      for (const geometry of activeSet) {
        this._disposeGeometry(geometry);
      }
    }

    // Dispose all pooled geometries
    for (const pool of this._pools.values()) {
      for (const geometry of pool) {
        this._disposeGeometry(geometry);
      }
    }

    // Cancel all timers
    for (const timerId of this._disposeTimers.values()) {
      clearTimeout(timerId);
    }

    // Clear all collections
    this._active.clear();
    this._pools.clear();
    this._disposeTimers.clear();

    this._isDisposed = true;
  }

  // ================================
  // Private Methods
  // ================================

  /**
   * Register built-in geometry factories.
   */
  private _registerBuiltInFactories(): void {
    // Box geometry
    this._factories.set("box", (params: GeometryParams) => {
      const width = params.width ?? 1;
      const height = params.height ?? 1;
      const depth = params.depth ?? 1;
      return new THREE.BoxGeometry(width, height, depth);
    });

    // Sphere geometry
    this._factories.set("sphere", (params: GeometryParams) => {
      const radius = params.radius ?? 0.5;
      const widthSegments = params.widthSegments ?? 32;
      const heightSegments = params.heightSegments ?? 32;
      return new THREE.SphereGeometry(radius, widthSegments, heightSegments);
    });

    // Cylinder geometry
    this._factories.set("cylinder", (params: GeometryParams) => {
      const radiusTop = params.radiusTop ?? params.radius ?? 0.5;
      const radiusBottom = params.radiusBottom ?? params.radius ?? 0.5;
      const height = params.height ?? 1;
      const radialSegments = params.radialSegments ?? 32;
      return new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments);
    });
  }

  /**
   * Get or create pool for a geometry type.
   *
   * @param type - Geometry type
   * @returns Pool array
   */
  private _getOrCreatePool(type: GeometryType): THREE.BufferGeometry[] {
    let pool = this._pools.get(type);
    if (!pool) {
      pool = [];
      this._pools.set(type, pool);
    }
    return pool;
  }

  /**
   * Mark geometry as active.
   *
   * @param type - Geometry type
   * @param geometry - Geometry instance
   */
  private _markActive(type: GeometryType, geometry: THREE.BufferGeometry): void {
    let activeSet = this._active.get(type);
    if (!activeSet) {
      activeSet = new Set();
      this._active.set(type, activeSet);
    }
    activeSet.add(geometry);

    // Update tracking
    const trackingData = this._tracking.get(geometry);
    if (trackingData) {
      trackingData.active = true;
      trackingData.pooledAt = undefined;
    }
  }

  /**
   * Dispose a single geometry.
   *
   * @param geometry - Geometry to dispose
   */
  private _disposeGeometry(geometry: THREE.BufferGeometry): void {
    if (geometry && typeof geometry.dispose === "function") {
      geometry.dispose();
    }

    // Cancel timer if exists
    this._cancelDisposeTimer(geometry);
  }

  /**
   * Start auto-dispose timer for a pooled geometry.
   *
   * @param geometry - Pooled geometry
   */
  private _startDisposeTimer(geometry: THREE.BufferGeometry): void {
    const timerId = setTimeout(() => {
      const trackingData = this._tracking.get(geometry);
      if (!trackingData || trackingData.active) {
        // Already acquired or disposed
        return;
      }

      const { type } = trackingData;
      const pool = this._pools.get(type);
      if (!pool) return;

      // Remove from pool
      const index = pool.indexOf(geometry);
      if (index !== -1) {
        pool.splice(index, 1);
      }

      // Dispose
      this._disposeGeometry(geometry);
    }, this._options.disposeThresholdMs) as unknown as number;

    this._disposeTimers.set(geometry, timerId);
  }

  /**
   * Cancel auto-dispose timer for a geometry.
   *
   * @param geometry - Geometry
   */
  private _cancelDisposeTimer(geometry: THREE.BufferGeometry): void {
    const timerId = this._disposeTimers.get(geometry);
    if (timerId !== undefined) {
      clearTimeout(timerId);
      this._disposeTimers.delete(geometry);
    }
  }

  /**
   * Check if manager has been disposed.
   *
   * @throws Error if disposed
   */
  private _checkDisposed(): void {
    if (this._isDisposed) {
      throw new Error("GeometryPoolManager has been disposed");
    }
  }
}
