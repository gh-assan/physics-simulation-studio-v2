/**
 * Test: Flag Plugin Control Panel Parameter Updates
 * Verifies parameter changes from control panel propagate to runtime simulation effects
 * This enforces Task 2: parameter updates should apply immediately, not just on restart
 */

import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { FlagSimulationPlugin } from "../index";

describe("FlagSimulationPlugin - Control Panel Parameter Wiring (Task 2)", () => {
  it("should apply wind speed changes to force calculations mid-simulation", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;
    const meta = plugin.__internalClothMeta;

    // Initial wind speed from metadata
    const initialWindSpeed = meta.windSpeed;
    expect(initialWindSpeed).toBeDefined();

    // Simulate parameter update from control panel
    plugin["updateParameter"]("wind", "windSpeed", 10.0);

    // FAILING TEST: Parameter should update metadata immediately
    expect(meta.windSpeed).toBe(10.0);
    expect(meta.windSpeed).not.toBe(initialWindSpeed);
  });

  it("should apply gravity scale changes to force calculations mid-simulation", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;
    const meta = plugin.__internalClothMeta;

    const initialGravity = meta.gravityScale;
    expect(initialGravity).toBeDefined();

    // Update gravity from control panel
    plugin["updateParameter"]("physics", "gravityScale", 2.0);

    // Metadata should reflect change immediately
    expect(meta.gravityScale).toBe(2.0);
    expect(meta.gravityScale).not.toBe(initialGravity);
  });

  it("should apply damping changes to velocity calculations mid-simulation", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;
    const meta = plugin.__internalClothMeta;

    const initialDamping = meta.damping;
    expect(initialDamping).toBeDefined();

    // Update damping from control panel
    plugin["updateParameter"]("material", "damping", 0.1);

    // Metadata should reflect change immediately
    expect(meta.damping).toBe(0.1);
    expect(meta.damping).not.toBe(initialDamping);
  });

  it("should apply constraint stiffness changes mid-simulation", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;
    const meta = plugin.__internalClothMeta;

    const initialStiffness = meta.stiffnessStructural;
    expect(initialStiffness).toBeDefined();

    // Update structural stiffness from control panel
    plugin["updateParameter"]("constraints", "stiffnessStructural", 1200);

    // Metadata should reflect change immediately
    expect(meta.stiffnessStructural).toBe(1200);
    expect(meta.stiffnessStructural).not.toBe(initialStiffness);
  });

  it("should apply iterations/constraint solver count changes mid-simulation", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;
    const meta = plugin.__internalClothMeta;

    const initialIterations = meta.constraintIterations;
    expect(initialIterations).toBeDefined();

    // Update iterations from control panel
    plugin["updateParameter"]("constraints", "iterations", 12);

    // Metadata should reflect change immediately
    expect(meta.constraintIterations).toBe(12);
    expect(meta.constraintIterations).not.toBe(initialIterations);
  });

  it("should publish runtime-config-changed event when parameters updated", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Mock event bus to track published events
    const publishedEvents: Array<{ event: string; payload: any }> = [];
    const originalPublish = plugin.eventBus?.publish;
    plugin.eventBus.publish = jest.fn((event: string, payload: any) => {
      publishedEvents.push({ event, payload });
      originalPublish?.call(plugin.eventBus, event, payload);
    });

    // Update parameter
    plugin["updateParameter"]("physics", "gravityScale", 1.5);

    // Should publish runtime-config-changed event
    const configChangedEvents = publishedEvents.filter((e) => e.event === "runtime-config-changed");
    expect(configChangedEvents.length).toBeGreaterThan(0);
    expect(configChangedEvents[0].payload).toEqual({
      groupId: "physics",
      parameterId: "gravityScale",
      value: 1.5,
    });
  });

  it("should match RigidBodyPlugin parameter wiring pattern", () => {
    // This test documents that FlagSimulationPlugin should follow the same
    // parameter update pattern as RigidBodyPlugin:
    // 1. Update plugin state
    // 2. Update adapter/metadata (for immediate effect)
    // 3. Publish runtime-config-changed event
    // 4. Publish domain-specific event if applicable (e.g., physics-settings-changed)

    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Verify updateParameter method exists and is accessible
    expect(typeof plugin["updateParameter"]).toBe("function");

    // Verify metadata is mutable (for runtime updates)
    expect(plugin.__internalClothMeta).toBeDefined();
    const meta = plugin.__internalClothMeta;
    const originalValue = meta.windSpeed;

    plugin["updateParameter"]("wind", "windSpeed", originalValue + 5);
    expect(meta.windSpeed).toBe(originalValue + 5);
  });
});
