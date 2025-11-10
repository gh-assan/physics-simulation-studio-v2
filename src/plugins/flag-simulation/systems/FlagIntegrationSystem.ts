import { System } from "@core/System";
import type { World } from "@core/World";
import type { FlagClothPhysicsAdapter } from "../physics/FlagClothPhysicsAdapter";

/**
 * FlagIntegrationSystem
 * Integrates velocity and position updates for cloth vertices via adapter.
 *
 * Now delegates physics logic to FlagClothPhysicsAdapter for domain isolation.
 * The adapter encapsulates:
 * - Semi-implicit Euler integration
 * - Damping application
 * - Pinned vertex constraints
 * - Force clearing
 *
 * Features:
 * - Deterministic: No randomness in integration
 * - Stable: Handles large time steps with damping
 */
export class FlagIntegrationSystem extends System {
  private adapter: FlagClothPhysicsAdapter | null = null;

  constructor(
    private world: World,
    private plugin: any
  ) {
    super();
  }

  getName(): string {
    return "FlagIntegrationSystem";
  }

  /**
   * Arrow function property for conformity with test expectations.
   * Ensures execute() is own property (hasOwnProperty check passes).
   */
  execute = (_entities: any[], delta: number): void => {
    const meta = this.plugin.__internalClothMeta;
    if (!meta) return; // Cloth not initialized yet

    // Lazy-initialize adapter on first run
    if (!this.adapter) {
      const { FlagClothPhysicsAdapter } = require("../physics/FlagClothPhysicsAdapter");
      this.adapter = new FlagClothPhysicsAdapter(meta);
    }

    // Use fixed 0.016 delta (16ms) like the original system
    // The delta parameter from frame loop may not be accurate for cloth physics
    const fixedDelta = 0.016;

    // Delegate integration and force clearing to adapter
    // Note: adapter.step() does: applyForces -> solveConstraints -> integrate -> clearForces
    // We only need integrate and clearForces here (forces already applied by FlagForceApplicationSystem)
    this.adapter!.integrate(fixedDelta);
    this.adapter!.clearForces();
  };
}
