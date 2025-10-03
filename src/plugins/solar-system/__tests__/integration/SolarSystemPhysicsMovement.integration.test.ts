import { World } from "@core/World";
import { Position } from "@plugins/solar-system/components/Position";
import { Velocity } from "@plugins/solar-system/components/Velocity";
import { SolarSystemPhysicsAdapter } from "@plugins/solar-system/physics/SolarSystemPhysicsAdapter";
import { SolarSystemEntityCreationService } from "@plugins/solar-system/services/SolarSystemEntityCreationService";

/**
 * Solar System Physics Integration Test
 *
 * Tests that celestial bodies actually move due to gravitational physics,
 * following the same pattern as rigid body integration tests.
 */
describe("Solar System Physics Integration", () => {
  it("Earth orbits around Sun due to gravitational physics", async () => {
    // Create world and physics adapter
    const world = new World();
    const adapter = new SolarSystemPhysicsAdapter({
      gravitationalConstant: 6.6743e-11,
      mutualGravity: true,
    });

    // Create celestial bodies (Sun and Earth)
    const creationService = new SolarSystemEntityCreationService();

    // Create Sun at origin
    const sun = creationService.createCelestialBodyEntity({
      name: "Sun",
      mass: 1.989e30, // kg
      radius: 6.96e8, // meters
      bodyType: "star",
      position: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
    });
    world.addEntity(sun);

    // Create Earth at 1 AU distance with orbital velocity
    const earthDistance = 1.496e11; // 1 AU in meters
    const earthOrbitalVelocity = 29780; // m/s
    const earth = creationService.createCelestialBodyEntity({
      name: "Earth",
      mass: 5.972e24, // kg
      radius: 6.371e6, // meters
      bodyType: "planet",
      position: { x: earthDistance, y: 0, z: 0 },
      velocity: { x: 0, y: earthOrbitalVelocity, z: 0 },
    });
    world.addEntity(earth);

    // Get components for testing
    const earthPos = earth.getComponent(Position)!;
    const earthVel = earth.getComponent(Velocity)!;

    // Verify initial conditions
    expect(earthPos.x).toBe(earthDistance);
    expect(earthPos.y).toBe(0);
    expect(earthVel.linearY).toBe(earthOrbitalVelocity);

    const initialX = earthPos.x;
    const initialY = earthPos.y;

    // Initialize physics adapter with our entities
    const entities = world.getEntities();
    adapter.initializeFromEntities(entities);

    // Step physics simulation multiple times
    const timeStep = 3600; // 1 hour in seconds
    const steps = 24; // 24 hours = 1 day

    for (let i = 0; i < steps; i++) {
      adapter.step(timeStep);
      adapter.syncToComponents();
    }

    // After 1 day, Earth should have moved significantly due to orbital motion
    const deltaX = Math.abs(earthPos.x - initialX);
    const deltaY = Math.abs(earthPos.y - initialY);
    const totalMovement = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    // Earth should have moved at least 1000 km (1e6 meters) in a day
    expect(totalMovement).toBeGreaterThan(1e6);

    // Earth should still be roughly the same distance from Sun (conservation of energy)
    const currentDistance = Math.sqrt(earthPos.x * earthPos.x + earthPos.y * earthPos.y + earthPos.z * earthPos.z);
    const distanceChange = Math.abs(currentDistance - earthDistance);
    const relativeDistanceChange = distanceChange / earthDistance;

    // Distance should not change by more than 1% (stable orbit)
    expect(relativeDistanceChange).toBeLessThan(0.01);
  });

  it("handles manual physics adapter stepping and sync", async () => {
    // Test direct adapter usage (similar to stepEngineAndSync in rigid body tests)
    const world = new World();
    const adapter = new SolarSystemPhysicsAdapter();
    const creationService = new SolarSystemEntityCreationService();

    // Create a simple two-body system
    const sun = creationService.createCelestialBodyEntity({
      name: "Sun",
      mass: 1.989e30,
      radius: 6.96e8,
      bodyType: "star",
      position: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
    });
    world.addEntity(sun);

    const planet = creationService.createCelestialBodyEntity({
      name: "TestPlanet",
      mass: 5.972e24,
      radius: 6.371e6,
      bodyType: "planet",
      position: { x: 1e11, y: 0, z: 0 }, // Closer than Earth for faster motion
      velocity: { x: 0, y: 50000, z: 0 }, // Higher velocity
    });
    world.addEntity(planet);

    const planetPos = planet.getComponent(Position)!;
    const initialPos = { x: planetPos.x, y: planetPos.y, z: planetPos.z };

    // Initialize and step physics manually
    adapter.initializeFromEntities(world.getEntities());

    // Step for 10 time units
    for (let i = 0; i < 10; i++) {
      adapter.step(3600); // 1 hour steps
      adapter.syncToComponents();
    }

    // Planet should have moved
    const moved = Math.abs(planetPos.x - initialPos.x) > 1000 || Math.abs(planetPos.y - initialPos.y) > 1000 || Math.abs(planetPos.z - initialPos.z) > 1000;

    expect(moved).toBe(true);
  });
});
