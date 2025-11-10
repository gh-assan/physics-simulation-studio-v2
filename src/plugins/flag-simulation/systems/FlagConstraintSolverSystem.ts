import { System } from "@core/System";
import type { World } from "@core/World";
import type { FlagClothPhysicsAdapter } from "../physics/FlagClothPhysicsAdapter";

/**
 * FlagConstraintSolverSystem
 * Solves cloth constraints using Position-Based Dynamics (PBD) via adapter.
 *
 * Now delegates physics logic to FlagClothPhysicsAdapter for domain isolation.
 * The adapter encapsulates:
 * - Iterative constraint solving
 * - Structural, shear, and bend constraint groups
 * - Pinned vertex handling
 *
 * Properties:
 * - Deterministic (no randomness)
 * - Stable (handles large time steps)
 * - Extensible (supports different constraint types)
 */
export class FlagConstraintSolverSystem extends System {
  private adapter: FlagClothPhysicsAdapter | null = null;

  constructor(
    private world: World,
    private plugin: any
  ) {
    super();
  }

  getName(): string {
    return "FlagConstraintSolverSystem";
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

    // Delegate constraint solving to adapter
    this.adapter!.solveConstraints();
  };
}
