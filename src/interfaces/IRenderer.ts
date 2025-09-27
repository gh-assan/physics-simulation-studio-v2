import { World } from "@dimforge/rapier3d-compat";
import * as THREE from "three";

export interface IRenderer {
  update(world: World, scene: THREE.Scene, deltaTime: number): void;
  clear(): void;
  dispose(): void;
}
