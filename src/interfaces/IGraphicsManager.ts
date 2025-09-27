import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { IHighlighting } from "./IHighlighting";

export interface IGraphicsManager extends IHighlighting {
  getScene(): THREE.Scene;
  getCamera(): THREE.Camera;
  getRenderer(): THREE.WebGLRenderer;
  getCameraControls(): OrbitControls;
  start(): void;
  stop(): void;
  addRenderCallback(callback: (deltaTime: number) => void): void;
  removeRenderCallback(callback: (deltaTime: number) => void): void;
  addMesh(
    id: string,
    position: { x: number; y: number; z: number },
    rotation: { x: number; y: number; z: number; w: number },
    geometryType: "cube" | "sphere",
  ): void;
  removeMesh(id: string): void;
  updateMesh(
    id: string,
    position: { x: number; y: number; z: number },
    rotation: { x: number; y: number; z: number; w: number },
  ): void;

  // Physics object management methods
  removeTestObjects(): void;
  createPhysicsObject(
    id: string,
    type: "cube" | "sphere" | "cylinder",
    position: { x: number; y: number; z: number },
    size: any,
  ): THREE.Mesh;
  removePhysicsObject(id: string): void;
  updateObjectTransform(
    id: string,
    position: { x: number; y: number; z: number },
    rotation: { x: number; y: number; z: number; w: number },
  ): void;
  getMesh(id: string): THREE.Mesh | undefined;
  /** Decay and apply pending collision flash states (called per frame by orchestrator or Studio). */
  updateCollisionFlashes(): void;
  /** Ensure core infrastructure objects (lights, grid) exist; idempotent. */
  ensureInfrastructure(): { added: number; total: number };
  /** Set background color (hex string) */
  setBackgroundColor(hex: string): void;
  /** Attach a visual effects delegate to handle transient FX (e.g., collision flashes). */
  attachVisualEffects(delegate: {
    flashCollision(ids: string[]): void;
    update(): void;
  }): void;
  // highlightSelection inherited
  // flashCollision inherited
}
