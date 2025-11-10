import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { describe, expect, it } from "@jest/globals";
import { FlagSimulationPlugin } from "../index";

// EXPECTED TO FAIL (no initialization implemented yet).

describe("FlagSimulationPlugin - Initialization", () => {
  it("creates cloth metadata with vertices, pinned indices, and constraint arrays", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);

    // Tick to execute initialization system
    await harness.tick(16);

    const plugin: any = harness.plugin;
    const meta = plugin.__internalClothMeta; // populated by FlagInitializationSystem
    expect(meta).toBeDefined();

    const segmentsX = 10; // default expectation (will be sourced from schema later)
    const segmentsY = 6;
    const expectedVertexCount = (segmentsX + 1) * (segmentsY + 1);
    expect(meta.vertexCount).toBe(expectedVertexCount);
    expect(Array.isArray(meta.pinnedIndices)).toBe(true);
    // Pinned indices: LEFT EDGE only (where flag attaches to pole)
    // One vertex per row: segmentsY + 1 vertices
    expect(meta.pinnedIndices.length).toBe(segmentsY + 1);
    expect(meta.structuralConstraints).toBeDefined();
    expect(meta.shearConstraints).toBeDefined();
    expect(meta.bendConstraints).toBeDefined();
  });
});
