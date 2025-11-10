/**
 * Test: Flag Diagnostics API
 * Fails until getFlagDiagnostics() implemented to expose cloth debug info.
 */
import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { FlagSimulationPlugin } from "../index";

describe("FlagSimulationPlugin - Diagnostics", () => {
  it("should expose getFlagDiagnostics() with position, bounds, colors, lights, segments, counts", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin: any = harness.plugin;
    expect(typeof plugin.getFlagDiagnostics).toBe("function"); // implemented
    const diag = plugin.getFlagDiagnostics();
    expect(diag).toBeDefined();
    expect(diag.vertexCount).toBeGreaterThan(0);
    expect(diag.segmentsX).toBeGreaterThan(0);
    expect(diag.segmentsY).toBeGreaterThan(0);
    expect(diag.width).toBeGreaterThan(0); // width added to metadata
    expect(diag.height).toBeGreaterThan(0); // height added to metadata
    expect(diag.position).toBeDefined();
    expect(typeof diag.position.x).toBe("number");
    expect(diag.bounds).toBeDefined();
    expect(diag.bounds.maxX).toBeGreaterThan(diag.bounds.minX);
    expect(diag.bounds.minY).toBeLessThanOrEqual(diag.bounds.maxY);
    expect(Array.isArray(diag.sampleColors)).toBe(true);
    expect(diag.sampleColors.length).toBeGreaterThan(0);
    expect(typeof diag.lightCount).toBe("number");
  });
});
