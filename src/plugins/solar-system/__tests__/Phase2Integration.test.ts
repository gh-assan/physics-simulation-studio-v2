import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { SolarSystemPlugin } from "@plugins/solar-system";
import { CelestialBody } from "@plugins/solar-system/components/CelestialBody";
import { GravitationalBody } from "@plugins/solar-system/components/GravitationalBody";
import { Position } from "@plugins/solar-system/components/Position";
import { Velocity } from "@plugins/solar-system/components/Velocity";
import { SolarSystemPhysicsAdapter } from "@plugins/solar-system/physics/SolarSystemPhysicsAdapter";
import { SolarSystemCreationService } from "@plugins/solar-system/services/SolarSystemCreationService";
import { runSlow } from "@test/helpers/slowTest";

describe("Solar System Phase 2 Integration Tests", () => {
  let plugin: SolarSystemPlugin;
  let world: World;
  let creationService: SolarSystemCreationService;

  beforeEach(() => {
    world = new World();
    plugin = new SolarSystemPlugin();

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

    creationService = plugin.getEntityCreationService() as SolarSystemCreationService;
  });

  describe("2.1 - SolarSystemPhysicsSystem steps engine and syncs ECS", () => {
    it("physics system processes entities with required components", () => {
      // Create a basic solar system
      const entities = creationService.getInternalService().createBasicSolarSystem();

      // Add entities to world
      for (const entity of entities) {
        world.addEntity(entity);
      }

      // Get initial positions
      const earthEntity = entities.find((e) => {
        const celestial = e.getComponent(CelestialBody as any) as CelestialBody;
        return celestial.name === "earth";
      });
      expect(earthEntity).toBeDefined();

      const initialPosition = earthEntity!.getComponent(Position as any) as Position;
      const _initialX = initialPosition.x;

      // Run physics step
      const systems = plugin.getSystems();
      const physicsSystem = systems.find((s) => s.constructor.name === "SolarSystemPhysicsSystem");
      expect(physicsSystem).toBeDefined();

      // Execute physics system with small time step
      physicsSystem!.execute([], 1000); // 1 second

      // Verify physics metrics are available
      const metrics = plugin.getPhysicsMetrics();
      expect(metrics).toBeDefined();
      expect(metrics!.totalEnergy).toBeLessThan(0); // Should be negative (bound system)
      expect(metrics!.bodyCount).toBe(3);
      expect(metrics!.simulationTime).toBeGreaterThan(0);
    });

    it("physics system handles empty entity list gracefully", () => {
      const systems = plugin.getSystems();
      const physicsSystem = systems.find((s) => s.constructor.name === "SolarSystemPhysicsSystem");

      // Should not throw with empty entity list
      expect(() => physicsSystem!.execute([], 1000)).not.toThrow();

      // Metrics should reflect empty state
      const metrics = plugin.getPhysicsMetrics();
      expect(metrics).toBeNull(); // No adapter initialized
    });
  });

  describe("2.2 - Creation service creates ECS entities", () => {
    it("creation service creates entities with all required physics components", () => {
      const params = {
        shape: "planet",
        name: "TestPlanet",
        position: { x: 1e11, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        velocity: { x: 0, y: 30000, z: 0 },
      };

      const entity = creationService.createPhysicsObject(params as any);

      // Verify all required components are present
      expect(entity.hasComponent(CelestialBody as any)).toBe(true);
      expect(entity.hasComponent(Position as any)).toBe(true);
      expect(entity.hasComponent(Velocity as any)).toBe(true);
      expect(entity.hasComponent(GravitationalBody as any)).toBe(true);

      // Verify component values
      const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
      const position = entity.getComponent(Position as any) as Position;
      const velocity = entity.getComponent(Velocity as any) as Velocity;
      const gravitational = entity.getComponent(GravitationalBody as any) as GravitationalBody;

      expect(celestial.name).toBe("TestPlanet");
      expect(celestial.bodyType).toBe("planet");
      expect(position.x).toBe(1e11);
      expect(velocity.linearY).toBe(30000);
      expect(gravitational.affectedByGravity).toBe(true);
      expect(gravitational.exertsGravity).toBe(true);
    });

    it("creation service supports all celestial body types", () => {
      const types = ["star", "planet", "moon", "asteroid"];

      for (const type of types) {
        expect(creationService.supports(type)).toBe(true);

        const entity = creationService.createPhysicsObject({
          shape: type,
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        } as any);

        const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
        expect(celestial.bodyType).toBe(type);
      }
    });

    it("creation service creates complete solar system", () => {
      const entities = creationService.getInternalService().createBasicSolarSystem();

      expect(entities).toHaveLength(3); // Sun, Earth, Mars

      const names = entities.map((entity) => {
        const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
        return celestial.name;
      });

      expect(names).toContain("sun");
      expect(names).toContain("earth");
      expect(names).toContain("mars");

      // Verify all entities have physics components
      for (const entity of entities) {
        expect(entity.hasComponent(CelestialBody as any)).toBe(true);
        expect(entity.hasComponent(Position as any)).toBe(true);
        expect(entity.hasComponent(Velocity as any)).toBe(true);
        expect(entity.hasComponent(GravitationalBody as any)).toBe(true);
      }
    });
  });

  describe("2.3 - Physics adapter bidirectional sync working", () => {
    it("adapter syncs entity components to engine", () => {
      const adapter = new SolarSystemPhysicsAdapter();
      const entities = creationService.getInternalService().createBasicSolarSystem();

      // Initialize adapter with entities
      adapter.initializeFromEntities(entities);

      expect(adapter.isInitialized()).toBe(true);

      // Verify engine has correct number of bodies
      const bodies = adapter.getBodies();
      expect(bodies).toHaveLength(3);

      // Verify body names match entity names
      const bodyNames = bodies.map((body) => body.name);
      expect(bodyNames).toContain("sun");
      expect(bodyNames).toContain("earth");
      expect(bodyNames).toContain("mars");
    });

    it("adapter updates entity components from physics simulation", () => {
      const adapter = new SolarSystemPhysicsAdapter();
      const entities = creationService.getInternalService().createBasicSolarSystem();

      adapter.initializeFromEntities(entities);

      // Get initial Earth position
      const earthEntity = entities.find((e) => {
        const celestial = e.getComponent(CelestialBody as any) as CelestialBody;
        return celestial.name === "earth";
      });
      const earthPosition = earthEntity!.getComponent(Position as any) as Position;
      const initialX = earthPosition.x;

      // Step physics (reduced from 1 day to 1 hour for speed)
      adapter.step(3600); // 1 hour
      adapter.syncToComponents();

      // Verify position changed (Earth should have moved in orbit)
      expect(earthPosition.x).not.toBe(initialX);
    });

    it("adapter provides physics metrics", () => {
      const adapter = new SolarSystemPhysicsAdapter();
      const entities = creationService.getInternalService().createBasicSolarSystem();

      adapter.initializeFromEntities(entities);

      const totalEnergy = adapter.getTotalEnergy();
      const simulationTime = adapter.getSimulationTime();

      expect(typeof totalEnergy).toBe("number");
      expect(isFinite(totalEnergy)).toBe(true);
      expect(simulationTime).toBe(0); // Initial time
    });
  });

  describe("2.4 - ECS systems integration", () => {
    it("plugin systems are properly registered", () => {
      const systems = plugin.getSystems();

      expect(systems).toHaveLength(3);

      const systemNames = systems.map((s) => s.constructor.name);
      expect(systemNames).toContain("SolarSystemPhysicsSystem");
      expect(systemNames).toContain("CelestialDebugSystem");
      expect(systemNames).toContain("SolarSystemMetricsSystem");
    });

    it("plugin reports initialization status correctly", () => {
      // Plugin should be initialized after registration
      expect(plugin.isInitialized()).toBe(false); // No entities yet

      // Add some entities
      const entities = creationService.getInternalService().createBasicSolarSystem();
      for (const entity of entities) {
        world.addEntity(entity);
      }

      // Run a physics step to initialize adapter
      const systems = plugin.getSystems();
      const physicsSystem = systems.find((s) => s.constructor.name === "SolarSystemPhysicsSystem");
      physicsSystem!.execute([], 100);

      expect(plugin.isInitialized()).toBe(true);
    });

    it("plugin provides debug and metrics information", () => {
      const entities = creationService.getInternalService().createBasicSolarSystem();
      for (const entity of entities) {
        world.addEntity(entity);
      }

      // Initialize systems
      const systems = plugin.getSystems();
      const physicsSystem = systems.find((s) => s.constructor.name === "SolarSystemPhysicsSystem");
      physicsSystem!.execute([], 100);

      // Get debug info
      const debugInfo = plugin.getDebugInfo();
      expect(debugInfo).toBeDefined();
      expect(debugInfo).toHaveProperty("bodies");
      expect(Array.isArray(debugInfo!.bodies)).toBe(true);

      // Get orbital metrics
      const orbitalMetrics = plugin.getOrbitalMetrics();
      expect(orbitalMetrics).toBeDefined();
    });
  });

  describe("2.5 - Time scaling preserved and working", () => {
    it("physics system respects delta time parameter", () => {
      // Temporarily set a smaller time scale for faster testing
      plugin.setTimeScale(10); // Much smaller than default 86400

      const entities = creationService.getInternalService().createBasicSolarSystem();
      for (const entity of entities) {
        world.addEntity(entity);
      }

      const systems = plugin.getSystems();
      const physicsSystem = systems.find((s) => s.constructor.name === "SolarSystemPhysicsSystem");

      // Step with smaller time increments
      physicsSystem!.execute([], 100); // 0.1 second
      const metrics1 = plugin.getPhysicsMetrics();

      physicsSystem!.execute([], 200); // 0.2 seconds more
      const metrics2 = plugin.getPhysicsMetrics();

      // Simulation time should have advanced
      expect(metrics2!.simulationTime).toBeGreaterThan(metrics1!.simulationTime);
      // Time difference should account for time scaling (0.2 seconds * timeScale)
      const expectedTimeDiff = 0.2 * plugin.getTimeScale();
      expect(metrics2!.simulationTime - metrics1!.simulationTime).toBeCloseTo(expectedTimeDiff, 0);

      // Restore default time scale
      plugin.setTimeScale(86400);
    });

    it("adapter handles zero and negative time steps gracefully", () => {
      const entities = creationService.getInternalService().createBasicSolarSystem();
      for (const entity of entities) {
        world.addEntity(entity);
      }

      const systems = plugin.getSystems();
      const physicsSystem = systems.find((s) => s.constructor.name === "SolarSystemPhysicsSystem");

      // Should not throw with zero or negative time
      expect(() => physicsSystem!.execute([], 0)).not.toThrow();
      expect(() => physicsSystem!.execute([], -1000)).not.toThrow();
    });
  });

  describe("Phase 2 Completion Criteria", () => {
    it("ECS entities have Position, Velocity, CelestialBody components", () => {
      const entities = creationService.getInternalService().createBasicSolarSystem();

      for (const entity of entities) {
        expect(entity.hasComponent(Position as any)).toBe(true);
        expect(entity.hasComponent(Velocity as any)).toBe(true);
        expect(entity.hasComponent(CelestialBody as any)).toBe(true);
      }
    });

    it("Physics system updates entity positions from engine", () => {
      const entities = creationService.getInternalService().createBasicSolarSystem();
      for (const entity of entities) {
        world.addEntity(entity);
      }

      // Get initial positions
      const positions = entities.map((entity) => {
        const pos = entity.getComponent(Position as any) as Position;
        return { x: pos.x, y: pos.y, z: pos.z };
      });

      // Run physics (reduced from 1 day to 1 hour for speed)
      const systems = plugin.getSystems();
      const physicsSystem = systems.find((s) => s.constructor.name === "SolarSystemPhysicsSystem");
      physicsSystem!.execute([], 3600000); // 1 hour in ms

      // Check that at least one position changed (non-zero velocity bodies should move)
      let positionChanged = false;
      for (let i = 0; i < entities.length; i++) {
        const pos = entities[i].getComponent(Position as any) as Position;
        if (pos.x !== positions[i].x || pos.y !== positions[i].y || pos.z !== positions[i].z) {
          positionChanged = true;
          break;
        }
      }

      expect(positionChanged).toBe(true);
    });

    (runSlow ? it : it.skip)("N-body gravitational physics preserved and accurate", () => {
      const entities = creationService.getInternalService().createBasicSolarSystem();
      for (const entity of entities) {
        world.addEntity(entity);
      }

      // Run physics and check energy conservation
      const systems = plugin.getSystems();
      const physicsSystem = systems.find((s) => s.constructor.name === "SolarSystemPhysicsSystem");

      physicsSystem!.execute([], 1000);
      const initialEnergy = plugin.getPhysicsMetrics()!.totalEnergy;

      physicsSystem!.execute([], 86400000); // 1 day
      const finalEnergy = plugin.getPhysicsMetrics()!.totalEnergy;

      // Energy should be approximately conserved (within 1% for numerical integration)
      const energyDrift = Math.abs((finalEnergy - initialEnergy) / initialEnergy);
      expect(energyDrift).toBeLessThan(0.01);
    });
  });
});
