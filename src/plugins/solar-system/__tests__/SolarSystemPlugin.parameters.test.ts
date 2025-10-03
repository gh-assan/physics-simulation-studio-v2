import { ISimulationPlugin } from "@interfaces/ISimulationPlugin";
import { describe, expect, it } from "@jest/globals";
import { createServiceBag, loadPluginCtor } from "./testUtils";

describe("SolarSystemPlugin - Parameter Panel Integration", () => {
  it("should register control parameters and support updates", () => {
    const PluginCtor: { new (): ISimulationPlugin & { getTimeScale?: () => number } } = loadPluginCtor();
    const { bag } = createServiceBag();
    const plugin = new PluginCtor();

    plugin.registerWithServices?.(bag);

    expect(bag.controlPanelProviders).toBeDefined();
    expect(bag.controlPanelProviders!.length).toBeGreaterThan(0);

    const solarSystemProvider = bag.controlPanelProviders![0];
    expect(solarSystemProvider).toBeDefined();

    // Test parameter updates work
    const originalTimeScale = plugin.getTimeScale?.() ?? 1;
    solarSystemProvider.updateParameter?.("time", "timeScale", 5);
    const updatedTimeScale = plugin.getTimeScale?.() ?? 1;
    expect(updatedTimeScale).not.toBe(originalTimeScale);
    expect(updatedTimeScale).toBe(5);

    // Test another update
    solarSystemProvider.updateParameter?.("time", "timeScale", 7.5);
    const finalTimeScale = plugin.getTimeScale?.() ?? 1;
    expect(finalTimeScale).toBe(7.5);
  });
});
