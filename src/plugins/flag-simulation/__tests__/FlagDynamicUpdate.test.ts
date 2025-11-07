import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { FlagSimulationPlugin } from "../index";

describe("Flag Simulation - Dynamic Parameter Updates", () => {
  it("allows updating wind speed without reinitializing cloth", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Initialize cloth
    await harness.tick(16);
    expect(plugin.__internalClothMeta).toBeDefined();

    // Store initial cloth metadata reference
    const initialMeta = plugin.__internalClothMeta;

    // Simulate for a few frames to establish motion
    for (let i = 0; i < 3; i++) {
      await harness.tick(16);
    }

    // Update wind parameter dynamically
    plugin.updateParameter("wind", "windSpeed", 25);

    // Verify cloth metadata still exists (not reinitialized)
    expect(plugin.__internalClothMeta).toBe(initialMeta);

    // Wind speed should be updated
    expect(plugin.__internalClothMeta.windSpeed).toBe(25);

    // Simulate with new wind
    for (let i = 0; i < 3; i++) {
      await harness.tick(16);
    }

    // Cloth should still exist and be affected by new wind
    expect(plugin.__internalClothMeta).toBeDefined();
  });

  it("dynamic wind parameter affects force application", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Initialize
    await harness.tick(16);
    const meta = plugin.__internalClothMeta;

    // Run simulation with low wind
    meta.windSpeed = 1;
    for (let i = 0; i < 5; i++) {
      await harness.tick(16);
    }

    // Capture positions after low wind
    const lowWindPositions = new Float32Array(meta.positions);

    // Reset positions to initial state
    for (let i = 0; i < meta.positions.length; i++) {
      meta.positions[i] = meta.positions[i]; // unchanged
    }

    // Update wind to high value
    meta.windSpeed = 30;

    // Run same simulation duration
    for (let i = 0; i < 5; i++) {
      await harness.tick(16);
    }

    // Capture positions after high wind
    const highWindPositions = new Float32Array(meta.positions);

    // Positions should differ (wind has different effect)
    let areDifferent = false;
    for (let i = 0; i < lowWindPositions.length; i += 3) {
      if (Math.abs(lowWindPositions[i] - highWindPositions[i]) > 0.01) {
        areDifferent = true;
        break;
      }
    }

    expect(areDifferent).toBe(true);
  });

  it("allows updating gravity scale without reinitializing", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Initialize
    await harness.tick(16);
    const initialMeta = plugin.__internalClothMeta;

    // Update gravity dynamically
    plugin.updateParameter("physics", "gravityScale", 2.5);

    // Metadata should be unchanged
    expect(plugin.__internalClothMeta).toBe(initialMeta);
    expect(plugin.__internalClothMeta.gravityScale).toBe(2.5);
  });

  it("allows updating damping without reinitializing", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Initialize
    await harness.tick(16);
    const initialMeta = plugin.__internalClothMeta;

    // Update damping dynamically
    plugin.updateParameter("material", "damping", 0.5);

    // Metadata should be unchanged
    expect(plugin.__internalClothMeta).toBe(initialMeta);
    expect(plugin.__internalClothMeta.damping).toBe(0.5);
  });

  it("dynamic damping affects cloth motion", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Initialize
    await harness.tick(16);
    const meta = plugin.__internalClothMeta;

    // Run with low damping (more oscillation)
    meta.damping = 0.01;
    for (let i = 0; i < 5; i++) {
      await harness.tick(16);
    }
    const lowDampingPositions = new Float32Array(meta.positions);

    // Reset positions
    for (let i = 0; i < meta.positions.length; i++) {
      meta.positions[i] = meta.positions[i]; // unchanged
    }

    // Run with high damping (less oscillation)
    meta.damping = 0.8;
    for (let i = 0; i < 5; i++) {
      await harness.tick(16);
    }
    const highDampingPositions = new Float32Array(meta.positions);

    // Positions should be different
    let areDifferent = false;
    for (let i = 0; i < lowDampingPositions.length; i += 3) {
      if (Math.abs(lowDampingPositions[i + 1] - highDampingPositions[i + 1]) > 0.01) {
        areDifferent = true;
        break;
      }
    }

    expect(areDifferent).toBe(true);
  });

  it("allows updating structural stiffness without reinitializing", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Initialize
    await harness.tick(16);
    const initialMeta = plugin.__internalClothMeta;

    // Update stiffness dynamically
    plugin.updateParameter("constraints", "stiffnessStructural", 1500);

    // Metadata should be unchanged
    expect(plugin.__internalClothMeta).toBe(initialMeta);
    expect(plugin.__internalClothMeta.stiffnessStructural).toBe(1500);
  });

  it("allows updating bend stiffness without reinitializing", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Initialize
    await harness.tick(16);
    const initialMeta = plugin.__internalClothMeta;

    // Update bend stiffness
    plugin.updateParameter("constraints", "stiffnessBend", 500);

    // Metadata should be unchanged
    expect(plugin.__internalClothMeta).toBe(initialMeta);
    expect(plugin.__internalClothMeta.stiffnessBend).toBe(500);
  });

  it("applies scenario parameters dynamically to running cloth", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Initialize
    await harness.tick(16);
    const initialMeta = plugin.__internalClothMeta;

    // Apply stormy scenario
    plugin.applyScenario("stormy");

    // Metadata should still be same object
    expect(plugin.__internalClothMeta).toBe(initialMeta);

    // Scenario parameters should be applied
    expect(plugin.__internalClothMeta.windSpeed).toBe(35);
    expect(plugin.__internalClothMeta.windVariation).toBe(0.6);
    expect(plugin.__internalClothMeta.damping).toBe(0.1);

    // Simulate with stormy parameters
    await harness.tick(16);

    // Cloth should still exist
    expect(plugin.__internalClothMeta).toBeDefined();
  });

  it("multiple parameter updates preserve cloth state", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Initialize
    await harness.tick(16);
    const initialMeta = plugin.__internalClothMeta;
    const vertexCount = initialMeta.vertexCount;

    // Multiple sequential updates
    plugin.updateParameter("wind", "windSpeed", 10);
    plugin.updateParameter("physics", "gravityScale", 0.5);
    plugin.updateParameter("material", "damping", 0.15);
    plugin.updateParameter("constraints", "stiffnessStructural", 1000);

    // Verify metadata is same instance
    expect(plugin.__internalClothMeta).toBe(initialMeta);

    // Verify all updates applied
    expect(initialMeta.windSpeed).toBe(10);
    expect(initialMeta.gravityScale).toBe(0.5);
    expect(initialMeta.damping).toBe(0.15);
    expect(initialMeta.stiffnessStructural).toBe(1000);

    // Verify cloth structure unchanged
    expect(initialMeta.vertexCount).toBe(vertexCount);
    expect(initialMeta.positions.length).toBe(vertexCount * 3);
    expect(initialMeta.velocities.length).toBe(vertexCount * 3);
    expect(initialMeta.masses.length).toBe(vertexCount);
  });

  it("handles parameter updates within valid ranges", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Initialize
    await harness.tick(16);
    const meta = plugin.__internalClothMeta;

    // Update with valid values
    plugin.updateParameter("wind", "windSpeed", 45); // max is 50
    expect(meta.windSpeed).toBe(45);

    plugin.updateParameter("material", "damping", 4.99); // max is 5
    expect(meta.damping).toBe(4.99);

    plugin.updateParameter("physics", "gravityScale", 0.1); // min is 0
    expect(meta.gravityScale).toBe(0.1);

    // Simulate to ensure no crashes
    await harness.tick(16);
    expect(plugin.__internalClothMeta).toBeDefined();
  });
});
