import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { IHighlighting } from "./IHighlighting";
import { AppearancePolicy, InfrastructureMode, LightConfig, MeshObserver } from "./LightConfig";

export interface IGraphicsManager extends IHighlighting {
  getScene(): THREE.Scene;
  getCamera(): THREE.Camera;
  getRenderer(): THREE.WebGLRenderer;
  getCameraControls(): OrbitControls;
  start(): void;
  stop(): void;
  addRenderCallback(callback: (deltaTime: number) => void): void;
  removeRenderCallback(callback: (deltaTime: number) => void): void;
  addMesh(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }, geometryType: "cube" | "sphere"): void;
  removeMesh(id: string): void;
  updateMesh(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }): void;

  // Physics object management methods
  removeTestObjects(): void;
  createPhysicsObject(id: string, type: "cube" | "sphere" | "cylinder", position: { x: number; y: number; z: number }, size: any): THREE.Mesh;
  removePhysicsObject(id: string): void;
  updateObjectTransform(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }): void;
  getMesh(id: string): THREE.Mesh | undefined;
  /** Decay and apply pending collision flash states (called per frame by orchestrator or Studio). */
  updateCollisionFlashes(): void;
  /** Ensure core infrastructure objects (lights, grid) exist; idempotent. */
  ensureInfrastructure(): { added: number; total: number };
  /** Set background color (hex string) */
  setBackgroundColor(hex: string): void;
  /** Attach a visual effects delegate to handle transient FX (e.g., collision flashes). */
  attachVisualEffects(delegate: { flashCollision(ids: string[]): void; update(): void }): void;

  // Phase 31.A: Light management APIs
  /** Add a light to the scene with the given configuration. */
  addLight(id: string, config: LightConfig): void;
  /** Update an existing light's configuration. */
  updateLight(id: string, config: LightConfig): void;
  /** Remove a light from the scene. */
  removeLight(id: string): void;

  // Phase 31.A: Appearance and infrastructure policy APIs
  /** Set the appearance policy for mesh creation. */
  setAppearancePolicy(policy: AppearancePolicy): void;
  /** Get the current appearance policy. */
  getAppearancePolicy(): AppearancePolicy;
  /** Set the infrastructure mode for core lights and grid. */
  setInfrastructureMode(mode: InfrastructureMode): void;
  /** Get the current infrastructure mode. */
  getInfrastructureMode(): InfrastructureMode;

  // Phase 31.A: Mesh observer API
  /** Register an observer for mesh lifecycle events. Returns unregister function. */
  registerMeshObserver(observer: MeshObserver): () => void;

  // highlightSelection inherited
  // flashCollision inherited
}
