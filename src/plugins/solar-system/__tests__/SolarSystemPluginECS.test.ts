import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { World as ECSWorld } from "@core/World";
import { CelestialBody, GravitationalBody, Position, Velocity } from "../components";
import { SolarSystemPlugin } from "../index";

describe("SolarSystemPlugin ECS Integration", () => {
  let plugin: SolarSystemPlugin;
  let world: ECSWorld;
  let eventBus: ApplicationEventBus;
  let mockRenderingContext: any;

  beforeEach(() => {
    world = new ECSWorld();
    eventBus = new ApplicationEventBus();
    plugin = new SolarSystemPlugin();

    // Create mock RenderingContext
    mockRenderingContext = {
      registry: {
        create: jest.fn((opts: any) => opts.object),
        get: jest.fn(),
      },
      geometry: {
        acquire: jest.fn(() => ({ _mock: true })),
      },
      materials: {
        create: jest.fn(() => ({ _mock: true })),
      },
    };
  });

  test("should initialize with proper name", () => {
    expect(plugin.getName()).toBe("Solar System Plugin");
  });

  test("should register systems via registerWithServices", () => {
    const mockServiceBag = {
      world,
      eventBus,
      renderingContext: mockRenderingContext,
      logger: { info: jest.fn(), warn: jest.fn() },
    };

    plugin.registerWithServices(mockServiceBag as any);

    const systems = plugin.getSystems();
    expect(systems).toHaveLength(3);
    expect(systems[0].constructor.name).toBe("SolarSystemPhysicsSystem");
    expect(systems[1].constructor.name).toBe("CelestialDebugSystem");
    expect(systems[2].constructor.name).toBe("SolarSystemMetricsSystem");
  });

  test("should handle empty world gracefully", () => {
    const mockServiceBag = {
      world,
      eventBus,
      renderingContext: mockRenderingContext,
      logger: { info: jest.fn(), warn: jest.fn() },
    };

    plugin.registerWithServices(mockServiceBag as any);

    // Plugin should initialize even with no entities
    expect(plugin.getSystems()).toHaveLength(3);
    expect(plugin.getPhysicsMetrics()).toBeNull();
  });

  test("should provide debug information", () => {
    const mockServiceBag = {
      world,
      eventBus,
      renderingContext: mockRenderingContext,
      logger: { info: jest.fn(), warn: jest.fn() },
    };

    plugin.registerWithServices(mockServiceBag as any);

    const debugInfo = plugin.getDebugInfo();
    expect(debugInfo).toEqual({
      overlayCount: 0,
      bodies: [],
      isActive: false,
    });
  });

  test("should work with celestial entities", () => {
    // Create a test entity with all required components
    const { Entity } = require("@core/Entity");
    const entity = new Entity();

    const celestialBody = new CelestialBody("Test Star", 1.989e30, 6.96e8, "star");
    const position = new Position(0, 0, 0);
    const velocity = new Velocity(0, 0, 0);
    const gravitationalBody = new GravitationalBody(true, true);

    entity.addComponent(celestialBody);
    entity.addComponent(position);
    entity.addComponent(velocity);
    entity.addComponent(gravitationalBody);

    // Add entity to world
    world.addEntity(entity);

    // Register plugin
    const mockServiceBag = {
      world,
      eventBus,
      renderingContext: mockRenderingContext,
      logger: { info: jest.fn(), warn: jest.fn() },
    };

    plugin.registerWithServices(mockServiceBag as any);

    // Should detect the entity
    const debugInfo = plugin.getDebugInfo();
    expect(debugInfo?.bodies).toHaveLength(1);
    expect(debugInfo?.bodies[0].name).toBe("Test Star");
    expect(debugInfo?.bodies[0].bodyType).toBe("star");
  });

  test("should return parameter schema with grouped parameters", () => {
    const schema = plugin.getParameterSchema();
    expect(schema).toBeTruthy();
    expect(Object.keys(schema || {})).toEqual(expect.arrayContaining(["timeScale", "mutualGravity", "scenarioPreset"]));
    expect(schema?.timeScale?.type).toBe("number");
    expect(schema?.mutualGravity?.type).toBe("boolean");
    expect(schema?.scenarioPreset?.type).toBe("select");
  });

  test("should return entity creation service as null for Phase 1", () => {
    expect(plugin.getEntityCreationService()).toBeNull();
  });

  test("should return control panel provider with activation controls", () => {
    const provider = plugin.getControlPanelProvider();
    expect(provider).toBeDefined();
    expect(provider?.providerId).toBe("solar-system-provider");
    expect(provider?.getParameterGroups).toBeDefined();
  });
});
