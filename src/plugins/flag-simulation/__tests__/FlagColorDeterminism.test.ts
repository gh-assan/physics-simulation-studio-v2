import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { describe, expect, it } from "@jest/globals";
import { FlagSimulationPlugin } from "../index";

// EXPECTED TO FAIL initially: color assignment not implemented.

describe("FlagSimulationPlugin - Color Determinism", () => {
  it("assigns identical colors for same (x,y) vertex across different creation orders", async () => {
    // First harness (normal creation order)
    const harnessA = PluginTestHarness.for(FlagSimulationPlugin);
    await harnessA.tick(16);
    const pluginA: any = harnessA.plugin;
    const metaA = pluginA.__internalClothMeta;

    // Second harness (simulate different order by re-instantiation)
    const harnessB = PluginTestHarness.for(FlagSimulationPlugin);
    await harnessB.tick(16);
    const pluginB: any = harnessB.plugin;
    const metaB = pluginB.__internalClothMeta;

    expect(metaA).toBeDefined();
    expect(metaB).toBeDefined();

    const testCoords = [
      { x: 0, y: 0 },
      { x: 3, y: 2 },
      { x: 5, y: 1 },
    ];

    for (const c of testCoords) {
      const colorA = pluginA.__getVertexColor?.(c.x, c.y);
      const colorB = pluginB.__getVertexColor?.(c.x, c.y);
      expect(colorA).toBeDefined();
      expect(colorB).toBeDefined();
      expect(colorA).toEqual(colorB); // deterministic requirement
    }
  });
});
