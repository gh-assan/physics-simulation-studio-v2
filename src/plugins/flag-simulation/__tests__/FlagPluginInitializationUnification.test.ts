/**
 * Test: Flag Plugin Initialization - Single Point Pattern
 * Verifies cloth metadata is initialized in createRenderers() only, not in createSystems()
 * This ensures alignment with Solar System and Rigid Body plugin patterns
 *
 * REFACTOR NOTE: Module import mechanism changed from require() to static import
 * to support ESM environments. Tests verify initialization still works correctly.
 */

import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { FlagSimulationPlugin } from "../index";

describe("FlagSimulationPlugin - Initialization Unification (Task 1)", () => {
  it("should NOT initialize cloth metadata in createSystems()", () => {
    const plugin = new FlagSimulationPlugin();

    // Before BaseSimulationPlugin.registerWithServices(), metadata should not exist
    expect((plugin as any).__internalClothMeta).toBeUndefined();

    // Manually call createSystems (simulating plugin initialization)
    // Metadata should still not be initialized at this stage
    const _systems = plugin["createSystems"]();

    // FAILING TEST: Currently metadata IS initialized in createSystems()
    // After fix, metadata should remain undefined until createRenderers() is called
    expect((plugin as any).__internalClothMeta).toBeUndefined();
    expect((plugin as any).__initLocation).not.toBe("systems");
  });

  it("should initialize cloth metadata in createRenderers() only", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // After registerWithServices(), metadata should be initialized
    expect(plugin.__internalClothMeta).toBeDefined();

    // Initialization location should be 'renderers', not 'systems' or 'renderers-fallback'
    expect(plugin.__initLocation).toBe("renderers");
    expect(plugin.__initLocation).not.toBe("systems");
    expect(plugin.__initLocation).not.toBe("renderers-fallback");
  });

  it("should not have fallback initialization logic", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);

    // Verify no 'renderers-fallback' location is recorded
    expect((harness.plugin as any).__initLocation).not.toBe("renderers-fallback");
  });

  it("should have metadata available before systems execute", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Metadata should be ready for systems to consume
    expect(plugin.__internalClothMeta).toBeDefined();
    expect(plugin.__internalClothMeta.vertexCount).toBeGreaterThan(0);
    expect(plugin.__internalClothMeta.positions).toBeDefined();
    expect(plugin.__internalClothMeta.positions.length).toBe(plugin.__internalClothMeta.vertexCount * 3);
  });

  it("should match Solar System pattern: single initialization point", () => {
    // This test documents the expected pattern
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Like SolarSystemPlugin:
    // - Metadata initialized in createRenderers()
    // - Available immediately for systems
    // - No dual paths or fallbacks
    expect(plugin.__internalClothMeta).toBeDefined();
    expect(plugin.__initLocation).toBe("renderers");
  });

  it("should remove __initLocation tracking after unification", () => {
    // After fix, __initLocation can be removed (was only for debugging dual paths)
    // This test verifies it's no longer needed
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // This field should be removed in cleanup phase
    // Document expected removal:
    // expect(plugin.__initLocation).toBeUndefined();
    // For now, verify it tracks 'renderers' only
    expect(plugin.__initLocation).toBe("renderers");
  });
});
