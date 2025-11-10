import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { describe, expect, it } from "@jest/globals";
import { FlagSimulationPlugin } from "../index";

describe("FlagParameterBinding", () => {
  it("reads cloth dimensions from parameter schema defaults", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    await harness.tick(16);

    const plugin: any = harness.plugin;
    const meta = plugin.__internalClothMeta;
    expect(meta).toBeDefined();

    // Should read defaults: width=5, height=3, segmentsX=10, segmentsY=6
    // First vertex (top-left) positioned with flag attached to side of pole
    // poleRadius=0.1, so leftmost vertex x = 0.1 + (-2.5) = -2.4
    expect(meta.positions[0]).toBeCloseTo(-2.4, 5); // first vertex x = poleRadius - width/2
    expect(meta.positions[1]).toBeCloseTo(3, 5); // first vertex y = clothHeight (3)
  });

  it("reads vertex mass from parameter schema defaults", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    await harness.tick(16);

    const plugin: any = harness.plugin;
    const meta = plugin.__internalClothMeta;
    expect(meta).toBeDefined();
    // Default mass = 0.1
    expect(meta.masses[0]).toBeCloseTo(0.1, 5);
  });

  it("reads constraint stiffness values from parameter schema", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    await harness.tick(16);

    const plugin: any = harness.plugin;
    const meta = plugin.__internalClothMeta;
    expect(meta).toBeDefined();

    // Verify constraints exist with expected structure
    expect(meta.structuralConstraints.length).toBeGreaterThan(0);
    expect(meta.shearConstraints.length).toBeGreaterThan(0);
    expect(meta.bendConstraints.length).toBeGreaterThan(0);

    // Each constraint should have: v1, v2, restLength
    const structural = meta.structuralConstraints[0];
    expect(structural.v1).toBeDefined();
    expect(structural.v2).toBeDefined();
    expect(structural.restLength).toBeGreaterThan(0);
  });

  it("stores parameters in metadata for use by systems", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    await harness.tick(16);

    const plugin: any = harness.plugin;
    const meta = plugin.__internalClothMeta;
    expect(meta).toBeDefined();

    // Should include configurable parameters:
    // - damping
    // - gravityScale
    // - integrator type
    expect(meta.damping).toBeDefined();
    expect(meta.gravityScale).toBeDefined();
    expect(meta.integrator).toBeDefined();

    // Verify defaults from schema
    expect(meta.damping).toBe(0.02);
    expect(meta.gravityScale).toBe(1);
    expect(meta.integrator).toBe("semi-implicit");
  });

  it("supports stiffness values for structural, shear, and bend", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    await harness.tick(16);

    const plugin: any = harness.plugin;
    const meta = plugin.__internalClothMeta;
    expect(meta).toBeDefined();

    // Verify stiffness values are stored
    expect(meta.stiffnessStructural).toBe(800); // default
    expect(meta.stiffnessShear).toBe(600); // default
    expect(meta.stiffnessBend).toBe(300); // default
    expect(meta.constraintIterations).toBe(8); // default
  });

  it("includes color mode parameter in metadata", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    await harness.tick(16);

    const plugin: any = harness.plugin;
    const meta = plugin.__internalClothMeta;
    expect(meta).toBeDefined();

    // Color mode (stripeMode) should be accessible
    expect(meta.stripeMode).toBeDefined();
    expect(meta.stripeMode).toBe("horizontal"); // default
  });
});
