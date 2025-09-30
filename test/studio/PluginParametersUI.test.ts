import { PluginRegistry } from "@core/PluginRegistry";
import { Studio } from "@studio/Studio";

// No plugin-specific assertions; rely on generic parameter panel hook.

// Task23: Verifies a generic plugin parameters folder is created (no plugin-specific naming).

// (Removed fragile tweakpane introspection helper.)

describe("Studio Plugin Parameter Panel (Task23 UI Integration)", () => {
  it("creates either legacy or provider-driven parameter panels", async () => {
    const studio = new Studio();
    await studio.start();

    const registry: PluginRegistry = (studio as any).pluginRegistry;
    expect(registry.getPlugins().length).toBeGreaterThan(0);
    const hookTitle = (studio.ui as any).__test_lastParameterFolderTitle;
    // When a control panel provider is present, legacy panel is skipped; accept null in that case.
    if (hookTitle !== null) {
      expect(hookTitle).toBe("Plugin Parameters");
    } else {
      // Provider path: ensure control panel state has at least one group (uses new API)
      const cpState = (studio.ui as any).__test_getControlPanelState?.();
      expect(cpState && Object.keys(cpState).length).toBeGreaterThan(0);
    }

    // Future: refine to assert Shape control detection when we expose bindings metadata.
  });
});
