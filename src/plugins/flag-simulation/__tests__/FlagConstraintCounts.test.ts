import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { describe, expect, it } from "@jest/globals";
import { FlagSimulationPlugin } from "../index";

// EXPECTED TO FAIL (no implementation yet).

describe("FlagSimulationPlugin - Constraint Counts", () => {
  it("computes structural, shear, bend constraint counts for default resolution", async () => {
    const segmentsX = 10;
    const segmentsY = 6;

    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    await harness.tick(16); // Execute initialization

    const plugin: any = harness.plugin;
    const meta = plugin.__internalClothMeta;
    expect(meta).toBeDefined();

    // Formulas documented in planning task:
    // Horizontal: (segmentsX) * (segmentsY+1) = 10 * 7 = 70
    // Vertical: (segmentsX+1) * (segmentsY) = 11 * 6 = 66
    // Total structural = 70 + 66 = 136
    const expectedStructural = segmentsX * (segmentsY + 1) + (segmentsX + 1) * segmentsY;
    // Diagonal shear: 2 * segmentsX * segmentsY = 2 * 10 * 6 = 120
    const expectedShear = 2 * segmentsX * segmentsY;
    // Bend horizontal 2-step: (segmentsX-1) * (segmentsY+1) = 9 * 7 = 63
    // Bend vertical 2-step: (segmentsX+1) * (segmentsY-1) = 11 * 5 = 55
    // Total bend = 63 + 55 = 118
    const expectedBend = (segmentsX - 1) * (segmentsY + 1) + (segmentsX + 1) * (segmentsY - 1);

    expect(meta.structuralConstraints.length).toBe(expectedStructural);
    expect(meta.shearConstraints.length).toBe(expectedShear);
    expect(meta.bendConstraints.length).toBe(expectedBend);
  });
});
