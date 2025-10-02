import { ISimulationPlugin } from "@interfaces/ISimulationPlugin";
import { createServiceBag, loadPluginCtor } from "./testUtils";

describe("SolarSystemPlugin basic wiring", () => {
  it("registers loop & exposes timeScale control", () => {
    const PluginCtor: { new (): ISimulationPlugin & { timeScale?: number } } = loadPluginCtor();
    const { bag, scheduler } = createServiceBag();
    const plugin = new PluginCtor();
    plugin.registerWithServices?.(bag);
    const loopArg = scheduler.register.mock.calls[0][0];
    expect(loopArg.id).toBe("solar-system-physics");
    loopArg.tick(1); // smoke tick
    const provider = bag.controlPanelProviders![0];
    provider.updateParameter?.("time", "timeScale", 7);
    expect((plugin as any).getTimeScale?.() ?? (plugin as any).timeScale).toBe(7);
  });
});
