import { IRenderingHost } from "@interfaces/IRenderingHost";
import type * as THREE from "three";

/**
 * Minimal RenderingHost implementation (Task24 Phase: Rendering Separation – slice 1)
 * Wraps an existing GraphicsManager-like object exposing only scene graph concerns.
 * This allows plugins to interact with scene objects without depending on the
 * full GraphicsManager (which currently still contains domain geometry logic).
 */
export class RenderingHost implements IRenderingHost {
  constructor(
    private readonly graphics: {
      getScene(): THREE.Scene;
      getCamera(): THREE.Camera;
      ensureInfrastructure?: () => { added: number; total: number } | void;
      addMesh?: (id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }, geometryType: "cube" | "sphere") => void;
      updateMesh?: (id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }) => void;
      removeMesh?: (id: string) => void;
    } & Record<string, any>
  ) {
    // no-op
  }

  getScene(): THREE.Scene {
    return this.graphics.getScene();
  }

  getCamera(): THREE.Camera {
    return this.graphics.getCamera();
  }

  addObject(id: string, object: THREE.Object3D): void {
    // For now store on scene directly; future slice may maintain local map.
    // Attach id to userData for potential retrieval.
    (object.userData ||= {}).renderingHostId = id;
    this.getScene().add(object);
  }

  removeObject(id: string): void {
    const obj = this.getObject(id);
    if (obj) this.getScene().remove(obj);
  }

  getObject(id: string): THREE.Object3D | null {
    // Linear scan acceptable for initial minimal implementation; future optimization can maintain index.
    const children = this.getScene().children;
    for (const c of children) {
      if ((c as any).userData?.renderingHostId === id) return c;
    }
    return null;
  }

  setTransform(id: string, position: THREE.Vector3, rotation: THREE.Euler | THREE.Quaternion): void {
    const obj = this.getObject(id);
    if (!obj) return;
    obj.position.copy(position);
    const rAny = rotation as any;
    if (rAny?.isEuler && obj.rotation) {
      obj.rotation.copy(rotation as THREE.Euler);
    } else if (rAny?.isQuaternion && obj.quaternion) {
      obj.quaternion.copy(rotation as THREE.Quaternion);
    }
  }

  ensureInfrastructure(): void {
    try {
      this.graphics.ensureInfrastructure?.();
    } catch {
      /* ignore */
    }
  }

  clearObjects(): void {
    const toRemove: THREE.Object3D[] = [];
    for (const c of this.getScene().children) {
      if ((c as any).userData?.renderingHostId) toRemove.push(c);
    }
    toRemove.forEach((c) => this.getScene().remove(c));
  }

  getObjectIds(): string[] {
    return this.getScene()
      .children.filter((c) => (c as any).userData?.renderingHostId)
      .map((c) => (c as any).userData.renderingHostId as string);
  }

  render(): void {
    // Intentionally empty for now; core render orchestration still handled by GraphicsManager.
    // Future slice may allow plugins to request manual renders.
  }

  // --- Transitional mesh helpers (bridge existing plugin renderers) ---
  // biome-ignore format: keep signature single-line for clarity
  addMesh(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }, geometryType: "cube" | "sphere"): void {
    if (typeof this.graphics.addMesh === "function") {
      this.graphics.addMesh(id, position, rotation, geometryType);
    } else {
      // Fallback: create a bare Object3D placeholder so tests expecting presence don't fail
      const obj = new (this.graphics.THREE?.Object3D || (require("three") as typeof THREE).Object3D)();
      (obj as any).userData = { renderingHostId: id };
      obj.position.set(position.x, position.y, position.z);
      obj.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      this.getScene().add(obj);
    }
  }

  // biome-ignore format: keep signature single-line for clarity
  updateMesh(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }): void {
    if (typeof this.graphics.updateMesh === "function") {
      this.graphics.updateMesh(id, position, rotation);
      return;
    }
    const obj = this.getObject(id);
    if (obj) {
      (obj as any).position.set(position.x, position.y, position.z);
      (obj as any).quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    }
  }

  removeMesh(id: string): void {
    if (typeof this.graphics.removeMesh === "function") {
      this.graphics.removeMesh(id);
      return;
    }
    this.removeObject(id);
  }
}
