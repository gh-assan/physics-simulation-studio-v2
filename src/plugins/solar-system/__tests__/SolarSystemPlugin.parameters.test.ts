import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { describe, expect, it } from "@jest/globals";
import { SolarSystemPlugin } from "../index";

describe("SolarSystemPlugin - Parameter Panel Integration", () => {
  it("should register control parameters and support updates", () => {
    const harness = PluginTestHarness.for(SolarSystemPlugin);

    expect(harness.services.controlPanelProviders).toBeDefined();
    expect(harness.services.controlPanelProviders!.length).toBeGreaterThan(0);

    const solarSystemProvider = harness.services.controlPanelProviders![0];
    expect(solarSystemProvider).toBeDefined();

    // Test parameter updates work
    const originalTimeScale = (harness.plugin as any).getTimeScale?.() ?? 1;
    solarSystemProvider.updateParameter?.("time", "timeScale", 5);
    const updatedTimeScale = (harness.plugin as any).getTimeScale?.() ?? 1;
    expect(updatedTimeScale).not.toBe(originalTimeScale);
    expect(updatedTimeScale).toBe(5);

    // Test another update
    solarSystemProvider.updateParameter?.("time", "timeScale", 7.5);
    const finalTimeScale = (harness.plugin as any).getTimeScale?.() ?? 1;
    expect(finalTimeScale).toBe(7.5);
  });
});
