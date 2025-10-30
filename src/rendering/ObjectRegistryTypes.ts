/**
 * ObjectRegistry Type Definitions
 *
 * Type-safe interfaces for centralized Three.js object management
 * with O(1) lookups, tag-based queries, and lifecycle events.
 *
 * @module rendering/ObjectRegistryTypes
 */

import type * as THREE from "three";

/**
 * Unsubscribe function returned by event listeners
 */
export type Unsubscribe = () => void;

/**
 * Registry entry containing object, tags, layer, and metadata
 */
export interface RegistryEntry {
  /** Unique identifier for this entry */
  readonly id: string;

  /** The Three.js object being tracked */
  readonly object: THREE.Object3D;

  /** Optional tags for category-based queries */
  tags?: string[];

  /** Optional Three.js layer for rendering control */
  layer?: number;

  /** Optional plugin-specific metadata */
  meta?: Record<string, unknown>;
}

/**
 * Vector3-like position object
 */
export interface Vector3Like {
  x: number;
  y: number;
  z: number;
}

/**
 * Transform update options
 */
export interface TransformUpdate {
  /** New position */
  position?: Vector3Like;

  /** New rotation (Euler or Quaternion) */
  rotation?: THREE.Euler | THREE.Quaternion;
}

/**
 * Query filter options
 */
export interface QueryFilter {
  /** Filter by tag */
  tag?: string;

  /** Filter by layer */
  layer?: number;

  /** Custom filter predicate */
  predicate?: (entry: RegistryEntry) => boolean;
}

/**
 * Clear operation options
 */
export interface ClearOptions {
  /** Tags to preserve (entries with these tags won't be removed) */
  preserveTags?: string[];
}

/**
 * Lifecycle event types
 */
export type LifecycleEvent = "added" | "removed" | "updated";

/**
 * Event handler function
 */
export type EventHandler = (entry: RegistryEntry) => void;

/**
 * Handle for manipulating a registered object
 */
export interface RegistryHandle {
  /** Unique identifier */
  readonly id: string;

  /**
   * Update object transform
   * @param transform New position and/or rotation
   */
  update(transform: TransformUpdate): void;

  /**
   * Set object visibility
   * @param visible Whether object should be visible
   */
  setVisibility(visible: boolean): void;

  /**
   * Add a tag to this entry
   * @param tag Tag to add
   */
  addTag(tag: string): void;

  /**
   * Remove a tag from this entry
   * @param tag Tag to remove
   */
  removeTag(tag: string): void;

  /**
   * Dispose this entry (removes from registry and disposes resources)
   */
  dispose(): void;
}

/**
 * Core registry interface for managing Three.js objects
 */
export interface IObjectRegistry {
  /**
   * Create a new registry entry
   * @param entry Entry configuration
   * @returns Handle for manipulating the entry
   * @throws Error if id already exists
   */
  create(entry: Omit<RegistryEntry, "object"> & { object: THREE.Object3D }): RegistryHandle;

  /**
   * Get object by id (O(1) lookup)
   * @param id Entry identifier
   * @returns The Three.js object or undefined
   */
  get(id: string): THREE.Object3D | undefined;

  /**
   * Check if id exists in registry
   * @param id Entry identifier
   * @returns True if entry exists
   */
  has(id: string): boolean;

  /**
   * Remove entry by id (does not dispose resources)
   * @param id Entry identifier
   */
  remove(id: string): void;

  /**
   * Query entries with filtering
   * @param filter Query filter options
   * @returns Matching entries
   */
  query(filter: QueryFilter): RegistryEntry[];

  /**
   * Get all entries
   * @returns Array of all registry entries
   */
  getAll(): RegistryEntry[];

  /**
   * Get entries by tag (convenience method)
   * @param tag Tag to search for
   * @returns Entries with the specified tag
   */
  getByTag(tag: string): RegistryEntry[];

  /**
   * Subscribe to lifecycle events
   * @param event Event type to listen for
   * @param handler Event handler function
   * @returns Unsubscribe function
   */
  on(event: LifecycleEvent, handler: EventHandler): Unsubscribe;

  /**
   * Clear all entries or entries matching filter
   * @param options Clear options
   */
  clear(options?: ClearOptions): void;

  /**
   * Remove all entries with a specific tag
   * @param tag Tag to search for
   */
  removeByTag(tag: string): void;

  /**
   * Dispose entry and its resources (geometry, materials)
   * @param id Entry identifier
   */
  dispose(id: string): void;
}
