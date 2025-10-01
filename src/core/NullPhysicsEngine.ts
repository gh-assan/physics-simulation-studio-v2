import { IPhysicsEngine } from "@interfaces/IPhysicsEngine";

/**
 * NullPhysicsEngine
 * Inert implementation of IPhysicsEngine used as a stable placeholder so
 * Studio can always expose a non-undefined physics engine reference while
 * remaining runtime-agnostic. All methods are no-ops; values are deterministic.
 */
export class NullPhysicsEngine implements IPhysicsEngine<any> {
  // Maintain a stable gravity object reference so external observers holding
  // worldHandle.gravity see updated values without needing a new handle.
  private gravity = { x: 0, y: -9.81, z: 0 };
  private timestep = 1 / 60;
  private worldStub: any = {
    // minimal surface some code paths may probe
    gravity: this.gravity,
  };

  async init(): Promise<void> {
    // No-op: considered initialized immediately
  }
  isInitialized(): boolean {
    return true; // treat as ready so tests do not gate behaviors
  }
  step(_dt?: number): void {
    // no-op
  }
  getWorldHandle(): any {
    return this.worldStub;
  }
  setTimestep(dt: number): void {
    if (dt > 0) this.timestep = dt;
  }
  getTimestep(): number {
    return this.timestep;
  }
  setGravity(g: { x: number; y: number; z: number }): void {
    // Mutate existing object to preserve reference identity.
    this.gravity.x = g.x;
    this.gravity.y = g.y;
    this.gravity.z = g.z;
  }
  getGravity(): { x: number; y: number; z: number } {
    return { ...this.gravity };
  }
}
