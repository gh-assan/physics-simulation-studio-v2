import * as THREE from "three";

// Task 25 Refactor: Removed physics world argument to decouple rendering from physics engine specifics.
export interface IRenderer {
  update(scene: THREE.Scene, deltaTime: number): void;
  clear(): void;
  dispose(): void;
}
