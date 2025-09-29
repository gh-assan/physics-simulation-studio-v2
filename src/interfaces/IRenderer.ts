import * as THREE from "three";

export interface IRenderer {
  update(world: unknown, scene: THREE.Scene, deltaTime: number): void;
  clear(): void;
  dispose(): void;
}
