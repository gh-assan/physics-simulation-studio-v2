import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { FlagSimulationPlugin } from "../index";

/**
 * Task 40 Phase 2: Constraint Solver System
 *
 * Tests PBD-style constraint projection for cloth.
 * Constraints maintain edge lengths via iterative projection.
 * Ensures cloth doesn't stretch or compress excessively.
 */
describe("FlagConstraintSolverSystem", () => {
  it("maintains constraint edge lengths within tolerance", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Initialize cloth
    await harness.tick(16);

    const meta = plugin.__internalClothMeta;
    expect(meta).toBeDefined();

    // Tick several times to apply forces, constraints, and integration
    for (let i = 0; i < 5; i++) {
      await harness.tick(16);
    }

    // Check structural constraints are satisfied (within tolerance)
    const tolerance = 0.05; // 5% tolerance on rest length (forces can stretch cloth)
    const positions = meta.positions;

    for (const constraint of meta.structuralConstraints) {
      const v1 = constraint.v1;
      const v2 = constraint.v2;

      // Current edge vector
      const dx = positions[v2 * 3] - positions[v1 * 3];
      const dy = positions[v2 * 3 + 1] - positions[v1 * 3 + 1];
      const dz = positions[v2 * 3 + 2] - positions[v1 * 3 + 2];

      // Current length
      const currentLength = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const restLength = constraint.restLength;

      // Verify within tolerance
      const error = Math.abs(currentLength - restLength) / restLength;
      expect(error).toBeLessThan(tolerance);
    }
  });

  it("projects vertices toward constraint satisfaction", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);
    const meta = plugin.__internalClothMeta;

    // Get a constraint that's not pinned at both ends
    let testConstraint = null;
    for (const constraint of meta.structuralConstraints) {
      const v1Pinned = meta.pinnedIndices.includes(constraint.v1);
      const v2Pinned = meta.pinnedIndices.includes(constraint.v2);

      // Skip if both pinned
      if (!v1Pinned || !v2Pinned) {
        testConstraint = constraint;
        break;
      }
    }

    expect(testConstraint).toBeDefined();

    const v1 = testConstraint.v1;
    const v2 = testConstraint.v2;

    // Save original positions
    const origX1 = meta.positions[v1 * 3];
    const origY1 = meta.positions[v1 * 3 + 1];
    const origZ1 = meta.positions[v1 * 3 + 2];
    const origX2 = meta.positions[v2 * 3];
    const origY2 = meta.positions[v2 * 3 + 1];
    const origZ2 = meta.positions[v2 * 3 + 2];

    // Compute original length
    const origDx = origX2 - origX1;
    const origDy = origY2 - origY1;
    const origDz = origZ2 - origZ1;
    const _origLength = Math.sqrt(origDx * origDx + origDy * origDy + origDz * origDz);

    // Run ticks (forces accumulate, then constraints correct)
    for (let i = 0; i < 3; i++) {
      await harness.tick(16);
    }

    // Get current length after constraint solving
    const currDx = meta.positions[v2 * 3] - meta.positions[v1 * 3];
    const currDy = meta.positions[v2 * 3 + 1] - meta.positions[v1 * 3 + 1];
    const currDz = meta.positions[v2 * 3 + 2] - meta.positions[v1 * 3 + 2];
    const currLength = Math.sqrt(currDx * currDx + currDy * currDy + currDz * currDz);

    // Constraint solver should have maintained edge length close to rest length
    const restLength = testConstraint.restLength;
    const error = Math.abs(currLength - restLength) / restLength;

    // Should be within 5% (very loose tolerance since forces disturb it)
    expect(error).toBeLessThan(0.05);
  });

  it("respects pinned vertices in constraint projection", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);
    const meta = plugin.__internalClothMeta;

    // Find a constraint where one endpoint is pinned
    let pinnedConstraint = null;
    for (const constraint of meta.structuralConstraints) {
      const v1Pinned = meta.pinnedIndices.includes(constraint.v1);
      const v2Pinned = meta.pinnedIndices.includes(constraint.v2);

      if (v1Pinned || v2Pinned) {
        pinnedConstraint = constraint;
        break;
      }
    }

    expect(pinnedConstraint).toBeDefined();

    // Save pinned vertex position before
    const pinnedIdx = meta.pinnedIndices.includes(pinnedConstraint.v1) ? pinnedConstraint.v1 : pinnedConstraint.v2;
    const posBeforeX = meta.positions[pinnedIdx * 3];
    const posBeforeY = meta.positions[pinnedIdx * 3 + 1];
    const posBeforeZ = meta.positions[pinnedIdx * 3 + 2];

    // Run several ticks
    for (let i = 0; i < 3; i++) {
      await harness.tick(16);
    }

    // Verify pinned vertex didn't move
    const posAfterX = meta.positions[pinnedIdx * 3];
    const posAfterY = meta.positions[pinnedIdx * 3 + 1];
    const posAfterZ = meta.positions[pinnedIdx * 3 + 2];

    expect(posAfterX).toBe(posBeforeX);
    expect(posAfterY).toBe(posBeforeY);
    expect(posAfterZ).toBe(posBeforeZ);
  });
});
