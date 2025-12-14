/**
 * Test: FlagSimulationPlugin initialization pattern - Unified Single Point
 * Ensures cloth metadata is initialized during renderer creation phase ("renderers"),
 * not during system creation.
 *
 * This enforces the architectural pattern: single initialization point in createRenderers()
 * matching Solar System and Rigid Body plugin patterns.
 */
import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { FlagSimulationPlugin } from "../index";

describe("FlagSimulationPlugin - Unified Initialization Pattern", () => {
  it("should record initialization location as 'renderers' (single point)", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;
    // After refactor we expect initializeClothMetadata invoked from createRenderers only.
    expect(plugin.__initLocation).toBe("renderers");
    expect(plugin.__internalClothMeta).toBeDefined();
    expect(plugin.__internalClothMeta.vertexCount).toBeGreaterThan(0);
  });
});
