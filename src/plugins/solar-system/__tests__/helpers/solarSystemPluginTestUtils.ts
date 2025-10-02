import { SolarSystemPlugin } from "@plugins/solar-system";

/**
 * Shared test harness for SolarSystemPlugin (Task29 duplication refactor).
 */
export function makeSchedulerCapture() {
  const loops: any[] = [];
  return {
    register(loop: any) {
      loops.push(loop);
    },
    getLoop(id: string) {
      return loops.find((l) => l.id === id);
    },
    _loops: loops,
  };
}

export function makeServiceBag(overrides: Partial<any> = {}) {
  const scheduler = overrides.scheduler || makeSchedulerCapture();
  const bag = {
    logger: { info: jest.fn(), warn: jest.fn() },
    scheduler,
    controlPanelProviders: [],
    renderingHost: overrides.renderingHost,
  } as any;
  return bag;
}

export function createRegisteredPlugin(overrides: Partial<any> = {}) {
  const bag = makeServiceBag(overrides);
  const plugin = new SolarSystemPlugin();
  plugin.registerWithServices(bag);
  return { plugin, bag };
}
