import type { World as RapierWorld } from "@dimforge/rapier3d-compat";
import { ILogger } from "@interfaces/ILogger";
import { IPhysicsEngine } from "@interfaces/IPhysicsEngine";
import { RAPIER } from "./rapier";

/**
 * Rapier-backed implementation of IPhysicsEngine for rigid-body physics simulation
 * Moved from src/core/PhysicsEngine.ts as part of core boundary hardening
 * This isolates Rapier dependencies to the rigid-body plugin only
 */
export class PhysicsEngineAdapter implements IPhysicsEngine<RapierWorld> {
  private world: RapierWorld | null = null;
  private initialized = false;
  private timestep = 1 / 60;
  private gravity = { x: 0.0, y: -9.81, z: 0.0 };

  constructor(private logger?: ILogger) {
    // Logger is optional to avoid breaking existing construction paths; if absent, no-op logging
  }

  public async init(): Promise<void> {
    if (this.initialized) return;

    try {
      await RAPIER.init();
      // Use object-based World constructor per Rapier's latest API
      this.world = new RAPIER.World({ x: this.gravity.x, y: this.gravity.y, z: this.gravity.z });
      this.initialized = true;
      this.logger?.info("✅ PhysicsEngineAdapter: Rapier initialized successfully");
    } catch (error) {
      this.logger?.error("❌ PhysicsEngineAdapter: Failed to initialize Rapier:", error);
      throw error;
    }
  }

  /** Get opaque world handle for plugin adapters needing low-level access */
  public getWorldHandle(): RapierWorld {
    if (!this.world) {
      throw new Error("PhysicsEngineAdapter not initialized. Call init() first.");
    }
    return this.world;
  }

  /** Backwards compatibility: existing callers may still invoke getWorld() */
  // @deprecated Use getWorldHandle() – will be removed after Task24 completion
  public getWorld(): RapierWorld {
    return this.getWorldHandle();
  }

  public step(dt?: number): void {
    if (this.world) {
      // Use provided dt or fall back to configured timestep
      const deltaTime = dt ?? this.timestep;
      this.world.timestep = deltaTime; // Set rapier timestep if property exists
      this.world.step();
    }
  }

  public isInitialized(): boolean {
    return this.initialized;
  }

  public setGravity(g: { x: number; y: number; z: number }): void {
    this.gravity = { ...g };
    if (this.world) {
      this.world.gravity.x = g.x;
      this.world.gravity.y = g.y;
      this.world.gravity.z = g.z;
    }
  }

  public getGravity(): { x: number; y: number; z: number } {
    return { ...this.gravity };
  }

  public setTimestep(dt: number): void {
    if (dt <= 0) return;
    this.timestep = dt;
  }

  public getTimestep(): number {
    return this.timestep;
  }
}
