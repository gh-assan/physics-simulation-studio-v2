import { World } from "@dimforge/rapier3d-compat";

export interface IPhysicsEngine {
  init(): Promise<void>;
  /**
   * Returns the underlying Rapier world. Exposed in a typed way intentionally;
   * higher layers should still treat this as opaque simulation state and avoid
   * direct mutation of global settings outside provided engine methods.
   */
  getWorld(): World;
  step(): void;
  isInitialized(): boolean;
  setGravity(g: { x: number; y: number; z: number }): void;
  getGravity(): { x: number; y: number; z: number };
  setTimestep(dt: number): void;
  getTimestep(): number;
}
