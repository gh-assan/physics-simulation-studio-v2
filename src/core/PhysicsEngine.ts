import RAPIER, { World as RapierWorld } from "@dimforge/rapier3d-compat";
import { ILogger } from "../interfaces/ILogger";
import { IPhysicsEngine } from "../interfaces/IPhysicsEngine";

/**
 * Concrete Rapier-backed implementation of the generic IPhysicsEngine.
 * NOTE: This still resides in core pending Task24 extraction phase; will be
 * moved to a plugin adapter (`plugins/rigid-body`) so core has zero Rapier imports.
 */
export class PhysicsEngine implements IPhysicsEngine<RapierWorld> {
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
      this.world = new RAPIER.World(this.gravity);
      this.initialized = true;
      this.logger?.info("✅ PhysicsEngine: Rapier initialized successfully");
    } catch (error) {
      this.logger?.error("❌ PhysicsEngine: Failed to initialize Rapier:", error);
      throw error;
    }
  }

  /** Temporary method bridging old name getWorld() -> new getWorldHandle() */
  public getWorldHandle(): RapierWorld {
    if (!this.world) {
      throw new Error("PhysicsEngine not initialized. Call init() first.");
    }
    return this.world;
  }

  /** Backwards compatibility (will be removed): existing callers may still invoke getWorld(). */
  // @deprecated Use getWorldHandle() – will be removed after Task24 completion
  public getWorld(): RapierWorld {
    return this.getWorldHandle();
  }

  public step(): void {
    if (this.world) {
      this.world.timestep = this.timestep; // rapier property if available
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
