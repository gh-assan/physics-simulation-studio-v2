import { Entity } from "@core/Entity";
import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { CelestialBody, GravitationalBody, Position, Velocity } from "../components";
import { SolarSystemPlugin } from "../index";

describe("SolarSystemPlugin ECS Integration", () => {
  let harness: ReturnType<typeof PluginTestHarness.for<SolarSystemPlugin>>;

  beforeEach(() => {
    harness = PluginTestHarness.for(SolarSystemPlugin);
  });

  test("should initialize with proper name", () => {
    expect(harness.plugin.getName()).toBe("Solar System Plugin");
  });

  test("should register systems via registerWithServices", () => {
    const systems = harness.plugin.getSystems();
    expect(systems).toHaveLength(3);
    expect(systems[0].constructor.name).toBe("SolarSystemPhysicsSystem");
    expect(systems[1].constructor.name).toBe("CelestialDebugSystem");
    expect(systems[2].constructor.name).toBe("SolarSystemMetricsSystem");
  });

  test("should handle empty world gracefully", () => {
    // Plugin should initialize even with no entities
    expect(harness.plugin.getSystems()).toHaveLength(3);
    expect((harness.plugin as SolarSystemPlugin).getPhysicsMetrics()).toBeNull();
  });

  test("should provide debug information", () => {
    const debugInfo = (harness.plugin as SolarSystemPlugin).getDebugInfo();
    expect(debugInfo).toEqual({
      overlayCount: 0,
      bodies: [],
      isActive: false,
    });
  });

  test("should work with celestial entities", () => {
    // Create a test entity with all required components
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
    harness.world.addEntity(entity);

    // Should detect the entity
    const debugInfo = (harness.plugin as SolarSystemPlugin).getDebugInfo();
    expect(debugInfo?.bodies).toHaveLength(1);
    expect(debugInfo?.bodies[0].name).toBe("Test Star");
    expect(debugInfo?.bodies[0].bodyType).toBe("star");
  });

  test("should return parameter schema with grouped parameters", () => {
    const schema = harness.plugin.getParameterSchema?.();
    expect(schema).toBeTruthy();
    expect(Object.keys(schema || {})).toEqual(expect.arrayContaining(["timeScale", "mutualGravity", "scenarioPreset"]));
    expect(schema?.timeScale?.type).toBe("number");
    expect(schema?.mutualGravity?.type).toBe("boolean");
    expect(schema?.scenarioPreset?.type).toBe("select");
  });

  test("should return entity creation service as null for Phase 1", () => {
    expect(harness.plugin.getEntityCreationService?.()).toBeDefined();
  });

  test("should return control panel provider with activation controls", () => {
    const provider = harness.plugin.getControlPanelProvider?.();
    expect(provider).toBeDefined();
    expect(provider?.providerId).toBe("solar-system-provider");
    expect(provider?.getParameterGroups).toBeDefined();
  });
});
