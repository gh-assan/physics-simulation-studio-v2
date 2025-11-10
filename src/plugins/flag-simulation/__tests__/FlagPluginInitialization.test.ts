/**
 * Test: Flag Plugin Initialization Order
 * Verifies that the flag plugin initializes correctly following the standard plugin pattern
 */

import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { FlagSimulationPlugin } from "../index";

describe("FlagSimulationPlugin - Initialization Order", () => {
  it("should initialize cloth metadata before systems execute", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);

    // Metadata should be initialized after plugin setup
    const plugin = harness.plugin as any;
    expect(plugin.__internalClothMeta).toBeDefined();
    expect(plugin.__internalClothMeta.vertexCount).toBeGreaterThan(0);
  });

  it("should create renderer successfully", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);

    // Renderer should be created (access via internal field retained for backward compatibility)
    const plugin = harness.plugin as any;
    expect(plugin.__renderer).toBeDefined();
    expect(plugin.__renderer.mesh).toBeDefined();
    // Normals should be computed for lighting visibility
    const normalAttr = plugin.__renderer.geometry.getAttribute("normal");
    expect(normalAttr).toBeDefined();
  });

  it("should have physics systems registered (not initialization system)", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);

    const systems = (harness.plugin as any).getSystems?.();
    expect(systems).toBeDefined();
    expect(systems.length).toBeGreaterThan(0);

    // FlagInitializationSystem was removed as redundant
    const initSystem = systems.find((s: any) => s.getName?.() === "FlagInitializationSystem");
    expect(initSystem).toBeUndefined();

    // Should have physics systems instead
    const hasPhysicsSystems = systems.some((s: any) => ["FlagForceApplicationSystem", "FlagIntegrationSystem"].includes(s.getName?.()));
    expect(hasPhysicsSystems).toBe(true);
  });

  it("should initialize metadata in createRenderers (not in system)", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);

    // Metadata should be available immediately after plugin setup
    const plugin = harness.plugin as any;
    expect(plugin.__internalClothMeta).toBeDefined();
    expect(plugin.__internalClothMeta.vertexCount).toBeGreaterThan(0);

    // No manual system execution needed
  });

  it("should match renderer creation pattern of other plugins", () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);

    // Verify renderer was created
    const plugin = harness.plugin as any;
    const hasRenderer = plugin.__renderer !== undefined;
    expect(hasRenderer).toBe(true);
    // Confirm normals exist after renderer creation
    expect(plugin.__renderer.geometry.getAttribute("normal")).toBeDefined();
  });
});
