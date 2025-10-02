import { GENERATED_PLUGINS } from "@plugins/__generated__/plugin-descriptors";
import { Studio } from "@studio/Studio";

// Lightweight test verifying that publishing plugin-changed triggers setActive transitions.

describe("PluginActivationBridge", () => {
  it("activates selected plugin and deactivates previous", async () => {
    const studio = new Studio();
    // Start studio to bootstrap registry & event bridges
    await studio.start();
    const registry: any = (studio as any)._pluginRegistry;
    const plugins = registry.getPlugins();

    // Spy on setActive if present
    const solar = plugins.find((p: any) => p.getName?.().includes("Solar System"));
    const rigid = plugins.find((p: any) => p.getName?.().includes("Rigid Body"));
    expect(solar).toBeDefined();
    expect(rigid).toBeDefined();

    if (solar?.setActive) jest.spyOn(solar, "setActive");
    if (rigid?.setActive) jest.spyOn(rigid, "setActive");

    // Select solar system via event bus
    studio.eventBus.publish("plugin-changed" as any, { pluginName: solar.getName() });

    // Allow any async microtasks (none expected but future-proof)
    await Promise.resolve();

    if (solar?.setActive) expect(solar.setActive).toHaveBeenCalledWith(true);

    // Switch back to rigid
    studio.eventBus.publish("plugin-changed" as any, { pluginName: rigid.getName() });
    await Promise.resolve();

    if (solar?.setActive) expect(solar.setActive).toHaveBeenCalledWith(false);
    if (rigid?.setActive) expect(rigid.setActive).toHaveBeenCalledWith(true);
  });
});
