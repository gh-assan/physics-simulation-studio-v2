import { System } from "@core/System";
import type { World } from "@core/World";
import type { FlagClothPhysicsAdapter } from "../physics/FlagClothPhysicsAdapter";

/**
 * FlagForceApplicationSystem
 * Applies wind and gravity forces to cloth vertices via adapter.
 *
 * Now delegates physics logic to FlagClothPhysicsAdapter for domain isolation.
 * The adapter encapsulates:
 * - Wind force calculation (deterministic, seeded pseudo-random per vertex)
 * - Gravity force accumulation
 * - Force accumulation to forces array
 *
 * Pinned vertices are automatically skipped by the adapter.
 */
export class FlagForceApplicationSystem extends System {
  private adapter: FlagClothPhysicsAdapter | null = null;

  constructor(
    private world: World,
    private plugin: any
  ) {
    super();
  }

  getName(): string {
    return "FlagForceApplicationSystem";
  }

  /**
   * Arrow function property for conformity with test expectations.
   * Ensures execute() is own property (hasOwnProperty check passes).
   */
  execute = (_entities: any[], _delta: number): void => {
    const meta = this.plugin.__internalClothMeta;
    if (!meta) return; // Cloth not initialized yet

    // Lazy-initialize adapter on first run
    if (!this.adapter) {
      const { FlagClothPhysicsAdapter } = require("../physics/FlagClothPhysicsAdapter");
      this.adapter = new FlagClothPhysicsAdapter(meta);
    }

    // Use fixed 0.016 delta (16ms) like the original system
    // Force application doesn't depend on delta timing, so we use fixed value
    const fixedDelta = 0.016;

    // Delegate force application to adapter
    this.adapter!.applyForces(fixedDelta);
  };
}
