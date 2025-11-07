import { System } from "@core/System";
import type { World } from "@core/World";

/**
 * FlagConstraintSolverSystem
 * Solves cloth constraints using Position-Based Dynamics (PBD).
 *
 * Algorithm:
 * 1. For N iterations:
 *    - For each constraint (structural, shear, bend):
 *      - Compute current edge length
 *      - Project vertices toward rest length
 *      - Skip pinned vertices
 *
 * Properties:
 * - Deterministic (no randomness)
 * - Stable (handles large time steps)
 * - Extensible (supports different constraint types)
 */
export class FlagConstraintSolverSystem extends System {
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

    // Read iterations from metadata (set by initialization system from schema)
    const iterations = meta.constraintIterations;

    const positions = meta.positions;
    const pinnedIndices = meta.pinnedIndices;

    // === PBD Constraint Solver ===
    for (let iter = 0; iter < iterations; iter++) {
      // Solve structural constraints
      this.solveConstraints(meta.structuralConstraints, positions, pinnedIndices);

      // Solve shear constraints
      this.solveConstraints(meta.shearConstraints, positions, pinnedIndices);

      // Solve bend constraints
      this.solveConstraints(meta.bendConstraints, positions, pinnedIndices);
    }
  };

  /**
   * Solve a set of constraints via PBD projection.
   * For each constraint: compute edge length, project vertices if needed.
   */
  private solveConstraints(constraints: Array<{ v1: number; v2: number; restLength: number }>, positions: Float32Array, pinnedIndices: number[]): void {
    for (const constraint of constraints) {
      const v1 = constraint.v1;
      const v2 = constraint.v2;
      const restLength = constraint.restLength;

      // Current positions
      const x1 = positions[v1 * 3];
      const y1 = positions[v1 * 3 + 1];
      const z1 = positions[v1 * 3 + 2];

      const x2 = positions[v2 * 3];
      const y2 = positions[v2 * 3 + 1];
      const z2 = positions[v2 * 3 + 2];

      // Edge vector
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dz = z2 - z1;

      // Current length
      const currentLength = Math.sqrt(dx * dx + dy * dy + dz * dz);

      // Skip if length is zero (degenerate)
      if (currentLength < 1e-6) continue;

      // Correction vector
      const correction = (currentLength - restLength) / currentLength;

      // Correction delta
      const cdx = (dx * correction) / 2;
      const cdy = (dy * correction) / 2;
      const cdz = (dz * correction) / 2;

      // Apply correction to vertices (skip pinned)
      const v1Pinned = pinnedIndices.includes(v1);
      const v2Pinned = pinnedIndices.includes(v2);

      if (!v1Pinned) {
        positions[v1 * 3] += cdx;
        positions[v1 * 3 + 1] += cdy;
        positions[v1 * 3 + 2] += cdz;
      }

      if (!v2Pinned) {
        positions[v2 * 3] -= cdx;
        positions[v2 * 3 + 1] -= cdy;
        positions[v2 * 3 + 2] -= cdz;
      }
    }
  }
}
