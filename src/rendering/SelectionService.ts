import * as THREE from "three";
import type { ISelectionService, SelectionOptions } from "./SelectionServiceTypes";

interface CachedMaterial {
  material: THREE.MeshLambertMaterial;
  emissive: THREE.Color;
  emissiveIntensity: number;
}

/**
 * Selection service for managing object highlighting with material caching.
 * Supports multi-selection and restores original materials on deselection.
 */
export class SelectionService implements ISelectionService {
  private _scene: THREE.Scene;
  private _selected = new Set<string>();
  private _materialCache = new Map<string, CachedMaterial>();
  private _globalOptions: SelectionOptions = {
    highlightColor: 0xffff00,
    emissiveIntensity: 0.5,
  };
  private _disposed = false;

  constructor(scene: THREE.Scene) {
    this._scene = scene;
  }

  select(id: string, options?: SelectionOptions): void {
    this._checkDisposed();

    if (!id || typeof id !== "string" || id.trim() === "") {
      throw new Error("ID must be a non-empty string");
    }

    // Validate options
    if (options) {
      this._validateOptions(options);
    }

    // If already selected, skip
    if (this._selected.has(id)) {
      return;
    }

    const object = this._findObjectById(id);
    if (!object || !this._isMesh(object)) {
      return;
    }

    const mesh = object as THREE.Mesh;
    const material = mesh.material as THREE.MeshLambertMaterial;

    if (!material || !material.emissive) {
      return;
    }

    // Cache original material properties
    this._materialCache.set(id, {
      material,
      emissive: material.emissive.clone(),
      emissiveIntensity: material.emissiveIntensity ?? 1,
    });

    // Apply highlight
    const effectiveOptions = { ...this._globalOptions, ...options };
    material.emissive.setHex(effectiveOptions.highlightColor ?? 0xffff00);
    if (effectiveOptions.emissiveIntensity !== undefined) {
      material.emissiveIntensity = effectiveOptions.emissiveIntensity;
    }

    this._selected.add(id);
  }

  deselect(id?: string): void {
    this._checkDisposed();

    if (id === undefined) {
      // Deselect all
      const allIds = Array.from(this._selected);
      for (const selectedId of allIds) {
        this._deselectOne(selectedId);
      }
    } else {
      this._deselectOne(id);
    }
  }

  getSelected(): string[] {
    this._checkDisposed();
    return Array.from(this._selected);
  }

  isSelected(id: string): boolean {
    this._checkDisposed();
    return this._selected.has(id);
  }

  setOptions(options: SelectionOptions): void {
    this._checkDisposed();
    this._validateOptions(options);
    this._globalOptions = { ...this._globalOptions, ...options };
  }

  dispose(): void {
    if (this._disposed) {
      return;
    }

    // Restore all selected materials
    this.deselect();

    this._materialCache.clear();
    this._disposed = true;
  }

  // Private helper methods

  private _checkDisposed(): void {
    if (this._disposed) {
      throw new Error("SelectionService has been disposed");
    }
  }

  private _validateOptions(options: SelectionOptions): void {
    if (options.highlightColor !== undefined) {
      if (typeof options.highlightColor !== "number" || options.highlightColor < 0 || options.highlightColor > 0xffffff) {
        throw new Error("Highlight color must be a valid hex number (0x000000 - 0xFFFFFF)");
      }
    }

    if (options.emissiveIntensity !== undefined) {
      if (typeof options.emissiveIntensity !== "number" || options.emissiveIntensity < 0 || options.emissiveIntensity > 1) {
        throw new Error("Emissive intensity must be a number between 0 and 1");
      }
    }
  }

  private _deselectOne(id: string): void {
    if (!this._selected.has(id)) {
      return;
    }

    const cached = this._materialCache.get(id);
    if (!cached) {
      this._selected.delete(id);
      return;
    }

    const object = this._findObjectById(id);
    if (object && this._isMesh(object)) {
      const mesh = object as THREE.Mesh;
      const material = mesh.material as THREE.MeshLambertMaterial;

      // Only restore if the material is the same as when we cached
      if (material && material === cached.material && material.emissive) {
        material.emissive.copy(cached.emissive);
        if (material.emissiveIntensity !== undefined) {
          material.emissiveIntensity = cached.emissiveIntensity;
        }
      }
    }

    this._selected.delete(id);
    this._materialCache.delete(id);
  }

  private _findObjectById(id: string): THREE.Object3D | null {
    // Find object in scene by registry ID in userData
    let found: THREE.Object3D | null = null;

    this._scene.traverse((obj) => {
      if (obj.userData?.registryId === id) {
        found = obj;
      }
    });

    return found;
  }

  private _isMesh(object: THREE.Object3D): boolean {
    return (object as THREE.Mesh).isMesh === true || object.type === "Mesh";
  }
}
