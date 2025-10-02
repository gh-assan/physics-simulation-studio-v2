import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { IRuntimeScheduler } from "@interfaces/IRuntimeScheduler";

export function createMockScheduler(): jest.Mocked<IRuntimeScheduler> {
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

export function createServiceBag(): { bag: CoreServiceBag; scheduler: jest.Mocked<IRuntimeScheduler> } {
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

export function loadPluginCtor(): any {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require("@plugins/solar-system").SolarSystemPlugin;
}

export function loadEngineCtor(): any {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require("@plugins/solar-system/physics/engine/SolarSystemEngine").SolarSystemEngine;
}
