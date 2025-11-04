import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { SolarSystemPlugin } from "@plugins/solar-system";

describe("SolarSystemPlugin basic wiring", () => {
  it("exposes timeScale control and ECS systems", () => {
    const harness = PluginTestHarness.for(SolarSystemPlugin);

    // Test time scale parameter control
    const provider = harness.services.controlPanelProviders![0];
    provider.updateParameter?.("time", "timeScale", 7);
    expect((harness.plugin as any).getTimeScale?.() ?? (harness.plugin as any).timeScale).toBe(7);

    // Test ECS systems are properly set up
    const systems = harness.plugin.getSystems?.();
    expect(systems).toBeDefined();
    expect(systems!.length).toBeGreaterThan(0);
  });
});
