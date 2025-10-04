import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { SolarSystemPlugin } from "@plugins/solar-system";
import { CelestialBody } from "@plugins/solar-system/components/CelestialBody";
import { SolarSystemCreationService } from "@plugins/solar-system/services/SolarSystemCreationService";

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

export function setupSolarSystemPlugin(): { plugin: SolarSystemPlugin; world: World; creationService: SolarSystemCreationService } {
  const world = new World();
  const plugin = new SolarSystemPlugin();

  // Register plugin with world
  plugin.registerWithServices({
    world,
    eventBus: {
      publish: jest.fn(),
      subscribe: jest.fn(),
      emit: jest.fn(),
    },
    logger: { info: jest.fn(), warn: jest.fn() },
  } as any);

  const creationService = plugin.getEntityCreationService() as SolarSystemCreationService;

  return { plugin, world, creationService };
}

export function getCelestialBodyNames(world: World): string[] {
  return world
    .getEntities()
    .filter((e: Entity) => e.hasComponent(CelestialBody as any))
    .map((e: Entity) => {
      const celestial = e.getComponent(CelestialBody as any) as CelestialBody;
      return celestial.name;
    })
    .sort();
}

export function clearWorld(world: World): void {
  world.getEntities().forEach((e: Entity) => world.removeEntity(e.id));
}

export function loadPluginCtor(): any {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require("@plugins/solar-system").SolarSystemPlugin;
}

export function loadEngineCtor(): any {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require("@plugins/solar-system/physics/engine/SolarSystemEngine").SolarSystemEngine;
}
