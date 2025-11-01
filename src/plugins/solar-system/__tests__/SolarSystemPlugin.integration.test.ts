/**
 * Temporary Integration Test for Solar System Plugin UI Controls
 * This test reproduces the actual UI button click scenario to debug the
 * "world.addEntity is not a function" error.
 */

import { World as ECSWorld } from "@core/World";
import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { SolarSystemPlugin } from "../index";

describe("Solar System Plugin - UI Integration", () => {
  let plugin: SolarSystemPlugin;
  let world: ECSWorld;
  let mockScheduler: any;
  let controlPanelProviders: any[];

  beforeEach(() => {
    // Set up proper ECS world
    world = new ECSWorld();

    // Mock scheduler
    mockScheduler = {
      register: jest.fn(),
    };

    // Control panel providers array
    controlPanelProviders = [];

    // Create plugin and register with proper service bag
    plugin = new SolarSystemPlugin();

    const serviceBag: CoreServiceBag = {
      world,
      eventBus: {
        publish: jest.fn(),
        subscribe: jest.fn(),
      },
      logger: {
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn(),
      },
      scheduler: mockScheduler,
      controlPanelProviders,
      renderingContext: { registry: {}, geometry: {}, infrastructure: {} } as any,
      studio: null,
    };

    plugin.registerWithServices(serviceBag);
  });

  it("should handle Create Solar System button click without errors", () => {
    // Get the control panel provider that was registered
    expect(controlPanelProviders.length).toBeGreaterThan(0);

    const provider = controlPanelProviders[0];
    expect(provider).toBeDefined();

    // Find the activation group and its Create Solar System action
    const parameterGroups = provider.getParameterGroups();
    const activationGroup = parameterGroups.find((group: any) => group.id === "activation");
    expect(activationGroup).toBeDefined();

    const createSolarSystemAction = activationGroup.actions.find((action: any) => action.id === "createSolarSystem");
    expect(createSolarSystemAction).toBeDefined();

    // This should reproduce the error: "world.addEntity is not a function"
    expect(() => {
      createSolarSystemAction.handler();
    }).not.toThrow();

    // Verify that entities were actually created in the world
    const entities = world.getEntities();
    expect(entities.length).toBeGreaterThan(0);
  });

  it("should properly create celestial bodies through entity creation service", () => {
    // Test the entity creation service directly
    const creationService = plugin.getEntityCreationService();
    expect(creationService).toBeDefined();

    // Try to create and catch the actual error
    try {
      (creationService as any)?.createFromUIState({ kind: "solar-system" }, world);

      // If we get here, creation worked
      const entities = world.getEntities();
      expect(entities.length).toBeGreaterThan(0);
    } catch (error) {
      // Re-throw so test fails and we can see the error
      throw error;
    }
  });

  it("should have proper world reference for entity creation", () => {
    // Check if the plugin has proper access to the world
    const systems = plugin.getSystems();
    expect(systems.length).toBeGreaterThan(0);

    // The issue might be that we're passing a system instead of the world
    // Let's verify the createSolarSystem method has proper world access
    const creationService = plugin.getEntityCreationService();
    expect(creationService).toBeDefined();
  });
});
