import * as THREE from "three";
import type { ILogger } from "../interfaces/ILogger";
import type { EffectHandler, EffectPayload, IVisualEffectsBus, Unsubscribe } from "./VisualEffectsBusTypes";

interface ActiveEffect {
  objectId: string;
  mesh: THREE.Mesh;
  originalEmissive: THREE.Color;
  originalIntensity: number;
  endTime: number;
}

/**
 * Visual effects event bus for coordinating collision flashes, highlights,
 * and custom visual effects through a generic event system.
 */
export class VisualEffectsBus implements IVisualEffectsBus {
  private _scene: THREE.Scene;
  private _logger: ILogger;
  private _handlers = new Map<string, Set<EffectHandler>>();
  private _activeEffects: ActiveEffect[] = [];
  private _currentTime = 0;
  private _disposed = false;

  constructor(scene: THREE.Scene, logger: ILogger) {
    this._scene = scene;
    this._logger = logger;
  }

  register(eventType: string, handler: EffectHandler): Unsubscribe {
    this._checkDisposed();

    if (!eventType || eventType.trim() === "") {
      throw new Error("Event type must be a non-empty string");
    }

    if (typeof handler !== "function") {
      throw new Error("Handler must be a function");
    }

    if (!this._handlers.has(eventType)) {
      this._handlers.set(eventType, new Set());
    }

    const handlers = this._handlers.get(eventType)!;
    handlers.add(handler);

    // Return unsubscribe function
    return () => {
      handlers.delete(handler);
      if (handlers.size === 0) {
        this._handlers.delete(eventType);
      }
    };
  }

  emit(eventType: string, payload: EffectPayload): void {
    this._checkDisposed();

    if (!eventType || eventType.trim() === "") {
      throw new Error("Event type must be a non-empty string");
    }

    const handlers = this._handlers.get(eventType);
    if (!handlers || handlers.size === 0) {
      return;
    }

    // Call handlers, isolating errors
    for (const handler of handlers) {
      try {
        handler(payload);
      } catch (error) {
        // Log error but continue with other handlers
        this._logger.error(`Error in visual effects handler for '${eventType}':`, error);
      }
    }
  }

  flashCollision(ids: string[], duration = 100): void {
    this._checkDisposed();

    if (!Array.isArray(ids) || ids.length === 0) {
      throw new Error("IDs must be a non-empty array");
    }

    for (const id of ids) {
      const object = this._findObjectById(id);
      if (!object || !this._isMesh(object)) {
        continue;
      }

      const mesh = object as THREE.Mesh;
      const material = mesh.material as THREE.MeshLambertMaterial;

      if (!material.emissive) {
        continue;
      }

      // Store original emissive properties
      const originalEmissive = material.emissive.clone();
      const originalIntensity = material.emissiveIntensity ?? 1;

      // Apply red flash
      material.emissive.setHex(0xff0000);
      if (material.emissiveIntensity !== undefined) {
        material.emissiveIntensity = 1;
      }

      // Schedule restoration
      const endTime = this._currentTime + duration / 1000;
      this._activeEffects.push({
        objectId: id,
        mesh,
        originalEmissive,
        originalIntensity,
        endTime,
      });
    }
  }

  highlightObjects(ids: string[], color = 0xffff00): void {
    this._checkDisposed();

    if (!Array.isArray(ids) || ids.length === 0) {
      throw new Error("IDs must be a non-empty array");
    }

    for (const id of ids) {
      const object = this._findObjectById(id);
      if (!object || !this._isMesh(object)) {
        continue;
      }

      const mesh = object as THREE.Mesh;
      const material = mesh.material as THREE.MeshLambertMaterial;

      if (!material.emissive) {
        continue;
      }

      // Apply persistent highlight
      material.emissive.setHex(color);
      if (material.emissiveIntensity !== undefined) {
        material.emissiveIntensity = 1;
      }
    }
  }

  update(deltaTime: number): void {
    this._checkDisposed();

    this._currentTime += deltaTime;

    // Process active effects
    const remainingEffects: ActiveEffect[] = [];

    for (const effect of this._activeEffects) {
      if (this._currentTime >= effect.endTime) {
        // Restore original emissive
        const material = effect.mesh.material as THREE.MeshLambertMaterial;
        if (material && material.emissive) {
          material.emissive.copy(effect.originalEmissive);
          if (material.emissiveIntensity !== undefined) {
            material.emissiveIntensity = effect.originalIntensity;
          }
        }
      } else {
        // Effect still active
        remainingEffects.push(effect);
      }
    }

    this._activeEffects = remainingEffects;
  }

  dispose(): void {
    if (this._disposed) {
      return;
    }

    // Restore all active effects immediately
    for (const effect of this._activeEffects) {
      const material = effect.mesh.material as THREE.MeshLambertMaterial;
      if (material && material.emissive) {
        material.emissive.copy(effect.originalEmissive);
        if (material.emissiveIntensity !== undefined) {
          material.emissiveIntensity = effect.originalIntensity;
        }
      }
    }

    this._activeEffects = [];
    this._handlers.clear();
    this._disposed = true;
  }

  // Private helper methods

  private _checkDisposed(): void {
    if (this._disposed) {
      throw new Error("VisualEffectsBus has been disposed");
    }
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
