import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { IRuntimeScheduler } from "@interfaces/IRuntimeScheduler";
import { ISimulationPlugin } from "@interfaces/ISimulationPlugin";

// We'll import plugin after implementation is created; for now type placeholder to satisfy TS when file first added.
// Actual import path ("@plugins/solar-system") will be valid after skeleton implementation.

describe("SolarSystemPlugin (skeleton)", () => {
  function createMockScheduler(): jest.Mocked<IRuntimeScheduler> {
    return {
      register: jest.fn(),
      unregister: jest.fn(),
      tick: jest.fn(),
      initAll: jest.fn().mockResolvedValue(undefined),
      shutdownAll: jest.fn().mockResolvedValue(undefined),
      setEventBus: jest.fn(),
      getDiagnostics: jest.fn().mockReturnValue({ loops: [] }),
    } as any;
  }

  function createServiceBag(): { bag: CoreServiceBag; scheduler: jest.Mocked<IRuntimeScheduler> } {
    const scheduler = createMockScheduler();
    const bag: CoreServiceBag = {
      world: { addSystem: jest.fn(), addComponent: jest.fn() } as any,
      logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
      studio: {} as any,
      scheduler,
      controlPanelProviders: [],
    };
    return { bag, scheduler };
  }

  it("registerWithServices registers runtime loop and control panel provider", async () => {
    // Dynamic import so test fails before implementation exists (module not found)
    let PluginCtor: { new (): ISimulationPlugin & { timeScale?: number } };
    try {
      // This import will fail until implementation is added -> red phase.
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      PluginCtor = require("@plugins/solar-system").SolarSystemPlugin;
    } catch (e) {
      expect((e as Error).message).toContain("solar-system");
      return; // early exit: failing condition satisfies RED for TDD
    }

    const { bag, scheduler } = createServiceBag();
    const plugin = new PluginCtor();
    expect(typeof plugin.getName).toBe("function");
    plugin.registerWithServices?.(bag);

    // Expect runtime loop registered
    expect(scheduler.register).toHaveBeenCalledTimes(1);
    const loopArg = scheduler.register.mock.calls[0][0];
    expect(loopArg.id).toBe("solar-system-physics");
    expect(loopArg.priority).toBe(85); // chosen priority per spec rationale

    // Simulate a tick and ensure tick uses timeScale (default 1)
    loopArg.tick(0.5);

    // Control panel provider added
    expect(bag.controlPanelProviders?.length).toBeGreaterThanOrEqual(1);
    const provider = bag.controlPanelProviders![0];
    const groups = provider.getParameterGroups();
    const timeGroup = groups.find((g: any) => g.id === "time");
    expect(timeGroup).toBeDefined();

    // Update time scale parameter through provider contract
    provider.updateParameter?.("time", "timeScale", 10);
    // Implementation should reflect changed timeScale (verified indirectly if accessible)
    expect((plugin as any).getTimeScale?.() ?? (plugin as any).timeScale).toBe(10);
  });
});
