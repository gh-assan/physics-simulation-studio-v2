import { PluginRegistry } from "@core/PluginRegistry";
import { Studio } from "@studio/Studio";

// No plugin-specific assertions; rely on generic parameter panel hook.

// Task23: Verifies a generic plugin parameters folder is created (no plugin-specific naming).

// (Removed fragile tweakpane introspection helper.)

describe("Studio Plugin Parameter Panel (Task23 UI Integration)", () => {
  it("creates provider-driven parameter panels dynamically on plugin activation", async () => {
    const studio = new Studio();
    await studio.start();

    const registry: PluginRegistry = (studio as any).pluginRegistry;
    expect(registry.getPlugins().length).toBeGreaterThan(0);

    // With the new dynamic system, panels are only created when a plugin is activated
    // Check that plugins have control panel providers available
    const rigidBodyPlugin = registry.getPlugins().find((p: any) => p.getName?.().includes("Rigid Body"));
    expect(rigidBodyPlugin).toBeDefined();

    const provider = rigidBodyPlugin?.getControlPanelProvider?.();
    expect(provider).toBeDefined();
    expect(provider?.getParameterGroups?.().length).toBeGreaterThan(0);

    // Simulate plugin activation to trigger panel creation
    studio.eventBus.publish("plugin-changed" as any, { pluginName: rigidBodyPlugin?.getName() });

    // Allow async event processing
    await new Promise((resolve) => setTimeout(resolve, 10));

    // Check that control panel state was created for the active plugin
    const cpState = (studio.ui as any).__test_getControlPanelState?.();
    expect(cpState && Object.keys(cpState).length).toBeGreaterThan(0);
  });
});
