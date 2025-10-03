import { CoreServiceBag } from "@interfaces/ICoreServiceBag";

export function createServiceBag(): { bag: CoreServiceBag } {
  const bag: CoreServiceBag = {
    world: { addSystem: jest.fn(), addComponent: jest.fn() } as any,
    logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
    studio: {} as any,
    scheduler: {} as any, // Keep for interface compatibility but not used
    controlPanelProviders: [],
  };
  return { bag };
}

export function loadPluginCtor(): any {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require("@plugins/solar-system").SolarSystemPlugin;
}

export function loadEngineCtor(): any {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require("@plugins/solar-system/physics/engine/SolarSystemEngine").SolarSystemEngine;
}
