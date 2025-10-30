/**
 * ObjectRegistry - Centralized Three.js Object Management
 *
 * Purpose: Efficient O(1) lookups, tag-based queries, lifecycle events,
 * and automatic resource disposal for all Three.js objects in the scene.
 *
 * @module rendering/ObjectRegistry
 */

import { getLogger } from "@core/SharedLogger";
import * as THREE from "three";
import type { ClearOptions, EventHandler, IObjectRegistry, LifecycleEvent, QueryFilter, RegistryEntry, RegistryHandle, TransformUpdate } from "./ObjectRegistryTypes";

const logger = getLogger();

/**
 * Internal registry handle implementation
 */
class RegistryHandleImpl implements RegistryHandle {
  constructor(
    public readonly id: string,
    private readonly _registry: ObjectRegistry
  ) {}

  update(transform: TransformUpdate): void {
    this._registry.updateEntry(this.id, transform);
  }

  setVisibility(visible: boolean): void {
    this._registry.setEntryVisibility(this.id, visible);
  }

  addTag(tag: string): void {
    this._registry.addEntryTag(this.id, tag);
  }

  removeTag(tag: string): void {
    this._registry.removeEntryTag(this.id, tag);
  }

  dispose(): void {
    this._registry.dispose(this.id);
  }
}

/**
 * ObjectRegistry - Centralized Three.js object management
 */
export class ObjectRegistry implements IObjectRegistry {
  private _entries: Map<string, RegistryEntry> = new Map();
  private _tagIndex: Map<string, Set<string>> = new Map(); // tag -> Set<id>
  private _layerIndex: Map<number, Set<string>> = new Map(); // layer -> Set<id>
  private _eventHandlers: Map<LifecycleEvent, Set<EventHandler>> = new Map();
  private _disposed = false;

  constructor() {
    // Initialize event handler maps
    this._eventHandlers.set("added", new Set());
    this._eventHandlers.set("removed", new Set());
    this._eventHandlers.set("updated", new Set());
  }

  create(entry: Omit<RegistryEntry, "object"> & { object: THREE.Object3D }): RegistryHandle {
    this._checkDisposed();

    if (this._entries.has(entry.id)) {
      throw new Error(`Registry entry with id "${entry.id}" already exists`);
    }

    // Create immutable entry
    const registryEntry: RegistryEntry = {
      id: entry.id,
      object: entry.object,
      tags: entry.tags ? [...entry.tags] : undefined,
      layer: entry.layer,
      meta: entry.meta ? { ...entry.meta } : undefined,
    };

    // Store entry
    this._entries.set(entry.id, registryEntry);

    // Update tag index
    if (registryEntry.tags) {
      for (const tag of registryEntry.tags) {
        this._addToTagIndex(tag, entry.id);
      }
    }

    // Update layer index
    if (registryEntry.layer !== undefined) {
      this._addToLayerIndex(registryEntry.layer, entry.id);
    }

    // Emit added event
    this._emit("added", registryEntry);

    return new RegistryHandleImpl(entry.id, this);
  }

  get(id: string): THREE.Object3D | undefined {
    const entry = this._entries.get(id);
    return entry?.object;
  }

  has(id: string): boolean {
    return this._entries.has(id);
  }

  remove(id: string): void {
    const entry = this._entries.get(id);
    if (!entry) {
      return;
    }

    // Remove from tag index
    if (entry.tags) {
      for (const tag of entry.tags) {
        this._removeFromTagIndex(tag, id);
      }
    }

    // Remove from layer index
    if (entry.layer !== undefined) {
      this._removeFromLayerIndex(entry.layer, id);
    }

    // Remove entry
    this._entries.delete(id);

    // Emit removed event
    this._emit("removed", entry);
  }

  query(filter: QueryFilter): RegistryEntry[] {
    let candidates: string[] | undefined;

    // Start with tag filter if present (most selective)
    if (filter.tag) {
      const tagIds = this._tagIndex.get(filter.tag);
      candidates = tagIds ? Array.from(tagIds) : [];
    }

    // Apply layer filter
    if (filter.layer !== undefined) {
      const layerIds = this._layerIndex.get(filter.layer);
      const layerIdsArray = layerIds ? Array.from(layerIds) : [];

      if (candidates) {
        // Intersect with existing candidates
        candidates = candidates.filter((id) => layerIdsArray.includes(id));
      } else {
        candidates = layerIdsArray;
      }
    }

    // Get entries from candidates or all entries
    const entries = candidates ? candidates.map((id) => this._entries.get(id)).filter((e): e is RegistryEntry => e !== undefined) : Array.from(this._entries.values());

    // Apply predicate filter if present
    if (filter.predicate) {
      return entries.filter(filter.predicate);
    }

    return entries;
  }

  getAll(): RegistryEntry[] {
    return Array.from(this._entries.values());
  }

  getByTag(tag: string): RegistryEntry[] {
    const ids = this._tagIndex.get(tag);
    if (!ids) {
      return [];
    }

    return Array.from(ids)
      .map((id) => this._entries.get(id))
      .filter((e): e is RegistryEntry => e !== undefined);
  }

  on(event: LifecycleEvent, handler: EventHandler): () => void {
    const handlers = this._eventHandlers.get(event);
    if (handlers) {
      handlers.add(handler);
    }

    // Return unsubscribe function
    return () => {
      handlers?.delete(handler);
    };
  }

  clear(options?: ClearOptions): void {
    const preserveTags = options?.preserveTags;

    if (!preserveTags || preserveTags.length === 0) {
      // Clear all
      const ids = Array.from(this._entries.keys());
      for (const id of ids) {
        this.remove(id);
      }
      return;
    }

    // Clear except entries with preserved tags
    const idsToRemove: string[] = [];

    for (const [id, entry] of this._entries) {
      const hasPreservedTag = entry.tags?.some((tag) => preserveTags.includes(tag));

      if (!hasPreservedTag) {
        idsToRemove.push(id);
      }
    }

    for (const id of idsToRemove) {
      this.remove(id);
    }
  }

  removeByTag(tag: string): void {
    const ids = this._tagIndex.get(tag);
    if (!ids) {
      return;
    }

    // Copy ids before removing (avoid modifying during iteration)
    const idsToRemove = Array.from(ids);
    for (const id of idsToRemove) {
      this.remove(id);
    }
  }

  dispose(id?: string): void {
    // If id provided, dispose single entry
    if (id !== undefined) {
      const entry = this._entries.get(id);
      if (!entry) {
        return;
      }

      // Dispose Three.js resources if it's a mesh
      const obj = entry.object;
      if (obj instanceof THREE.Mesh) {
        // Dispose geometry
        if (obj.geometry && typeof obj.geometry.dispose === "function") {
          obj.geometry.dispose();
        }

        // Dispose material(s)
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            for (const mat of obj.material) {
              if (typeof mat.dispose === "function") {
                mat.dispose();
              }
            }
          } else if (typeof obj.material.dispose === "function") {
            obj.material.dispose();
          }
        }
      } // Remove from registry
      this.remove(id);
      return;
    }

    // Dispose entire registry
    if (this._disposed) {
      return;
    }

    // Clear all entries (will emit removed events)
    this.clear();

    // Clear event handlers
    this._eventHandlers.clear();

    this._disposed = true;
  }

  /**
   * Internal method to update entry transform (called by handle)
   */
  updateEntry(id: string, transform: TransformUpdate): void {
    const entry = this._entries.get(id);
    if (!entry) {
      return;
    }

    const obj = entry.object;

    if (transform.position) {
      // Use set() if available, otherwise manually set x/y/z
      if (typeof obj.position.set === "function") {
        obj.position.set(transform.position.x, transform.position.y, transform.position.z);
      }
      // Fallback for mocks/test environments
      obj.position.x = transform.position.x;
      obj.position.y = transform.position.y;
      obj.position.z = transform.position.z;
    }

    if (transform.rotation) {
      if (transform.rotation instanceof THREE.Euler) {
        if (typeof obj.rotation?.copy === "function") {
          obj.rotation.copy(transform.rotation);
        }
      } else if (transform.rotation instanceof THREE.Quaternion) {
        if (typeof obj.quaternion?.copy === "function") {
          obj.quaternion.copy(transform.rotation);
        } else {
          // Fallback for mocks
          obj.quaternion.x = transform.rotation.x;
          obj.quaternion.y = transform.rotation.y;
          obj.quaternion.z = transform.rotation.z;
          obj.quaternion.w = transform.rotation.w;
        }
      }
    }

    // Emit updated event
    this._emit("updated", entry);
  }

  /**
   * Internal method to set entry visibility (called by handle)
   */
  setEntryVisibility(id: string, visible: boolean): void {
    const entry = this._entries.get(id);
    if (!entry) {
      return;
    }

    entry.object.visible = visible;
  }

  /**
   * Internal method to add tag to entry (called by handle)
   */
  addEntryTag(id: string, tag: string): void {
    const entry = this._entries.get(id);
    if (!entry) {
      return;
    }

    // Initialize tags if needed
    if (!entry.tags) {
      entry.tags = [];
    }

    // Avoid duplicates
    if (!entry.tags.includes(tag)) {
      entry.tags.push(tag);
      this._addToTagIndex(tag, id);
    }
  }

  /**
   * Internal method to remove tag from entry (called by handle)
   */
  removeEntryTag(id: string, tag: string): void {
    const entry = this._entries.get(id);
    if (!entry || !entry.tags) {
      return;
    }

    const index = entry.tags.indexOf(tag);
    if (index !== -1) {
      entry.tags.splice(index, 1);
      this._removeFromTagIndex(tag, id);
    }
  }

  /**
   * Check if registry is disposed
   */
  private _checkDisposed(): void {
    if (this._disposed) {
      throw new Error("ObjectRegistry has been disposed");
    }
  }

  /**
   * Add id to tag index
   */
  private _addToTagIndex(tag: string, id: string): void {
    let ids = this._tagIndex.get(tag);
    if (!ids) {
      ids = new Set();
      this._tagIndex.set(tag, ids);
    }
    ids.add(id);
  }

  /**
   * Remove id from tag index
   */
  private _removeFromTagIndex(tag: string, id: string): void {
    const ids = this._tagIndex.get(tag);
    if (ids) {
      ids.delete(id);
      if (ids.size === 0) {
        this._tagIndex.delete(tag);
      }
    }
  }

  /**
   * Add id to layer index
   */
  private _addToLayerIndex(layer: number, id: string): void {
    let ids = this._layerIndex.get(layer);
    if (!ids) {
      ids = new Set();
      this._layerIndex.set(layer, ids);
    }
    ids.add(id);
  }

  /**
   * Remove id from layer index
   */
  private _removeFromLayerIndex(layer: number, id: string): void {
    const ids = this._layerIndex.get(layer);
    if (ids) {
      ids.delete(id);
      if (ids.size === 0) {
        this._layerIndex.delete(layer);
      }
    }
  }

  /**
   * Emit lifecycle event
   */
  private _emit(event: LifecycleEvent, entry: RegistryEntry): void {
    const handlers = this._eventHandlers.get(event);
    if (!handlers) {
      return;
    }

    for (const handler of handlers) {
      try {
        handler(entry);
      } catch (error) {
        // Log error but continue with other handlers
        logger.error(`Error in ${event} event handler:`, error);
      }
    }
  }
}
