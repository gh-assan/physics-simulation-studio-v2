import { PluginRegistry } from "@core/PluginRegistry";
import { Studio } from "@studio/Studio";

// No plugin-specific assertions; rely on generic parameter panel hook.

// Task23: Verifies a generic plugin parameters folder is created (no plugin-specific naming).

// (Removed fragile tweakpane introspection helper.)

describe("Studio Plugin Parameter Panel (Task23 UI Integration)", () => {
  it("creates a generic plugin parameter folder", async () => {
    const studio = new Studio();
    await studio.start();

    const registry: PluginRegistry = (studio as any).pluginRegistry;
    expect(registry.getPlugins().length).toBeGreaterThan(0);
    const hookTitle = (studio.ui as any).__test_lastParameterFolderTitle;
    expect(hookTitle).toBe("Plugin Parameters");

    // Future: refine to assert Shape control detection when we expose bindings metadata.
  });
});
