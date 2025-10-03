import { ISimulationPlugin } from "@interfaces/ISimulationPlugin";
import { createServiceBag, loadPluginCtor } from "./testUtils";

describe("SolarSystemPlugin basic wiring", () => {
  it("exposes timeScale control and ECS systems", () => {
    const PluginCtor: { new (): ISimulationPlugin & { timeScale?: number } } = loadPluginCtor();
    const { bag } = createServiceBag();
    const plugin = new PluginCtor();
    plugin.registerWithServices?.(bag);

    // Test time scale parameter control
    const provider = bag.controlPanelProviders![0];
    provider.updateParameter?.("time", "timeScale", 7);
    expect((plugin as any).getTimeScale?.() ?? (plugin as any).timeScale).toBe(7);

    // Test ECS systems are properly set up
    const systems = plugin.getSystems?.();
    expect(systems).toBeDefined();
    expect(systems!.length).toBeGreaterThan(0);
  });
});
