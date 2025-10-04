import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { CelestialBody } from "@plugins/solar-system/components/CelestialBody";
import { GravitationalBody } from "@plugins/solar-system/components/GravitationalBody";
import { Position } from "@plugins/solar-system/components/Position";
import { Velocity } from "@plugins/solar-system/components/Velocity";
import { SolarSystemCreationService } from "@plugins/solar-system/services/SolarSystemCreationService";

// Mock World class
jest.mock("@core/World");

describe("SolarSystemCreationService", () => {
  let service: SolarSystemCreationService;
  let mockWorld: jest.Mocked<World>;

  beforeEach(() => {
    service = new SolarSystemCreationService();
    mockWorld = new World() as jest.Mocked<World>;
    mockWorld.addEntity = jest.fn();
  });

  describe("IEntityCreationService interface compliance", () => {
    it("implements getName method", () => {
      expect(service.getName()).toBe("SolarSystemEntityCreation");
    });

    it("supports celestial body kinds", () => {
      expect(service.supports("star")).toBe(true);
      expect(service.supports("planet")).toBe(true);
      expect(service.supports("moon")).toBe(true);
      expect(service.supports("asteroid")).toBe(true);
      expect(service.supports("solar-system")).toBe(true);
    });

    it("does not support non-celestial kinds", () => {
      expect(service.supports("cube")).toBe(false);
      expect(service.supports("sphere")).toBe(false);
      expect(service.supports("cylinder")).toBe(false);
      expect(service.supports("invalid")).toBe(false);
    });

    it("implements createPhysicsObject method", () => {
      expect(typeof service.createPhysicsObject).toBe("function");
    });

    it("implements createFromUIState method", () => {
      expect(typeof service.createFromUIState).toBe("function");
    });
  });

  describe("createPhysicsObject", () => {
    it("creates entity for star type", () => {
      const params = {
        shape: "star",
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };

      const entity = service.createPhysicsObject(params as any);

      expect(entity).toBeInstanceOf(Entity);
      expect(entity.hasComponent(CelestialBody as any)).toBe(true);
      expect(entity.hasComponent(Position as any)).toBe(true);
      expect(entity.hasComponent(Velocity as any)).toBe(true);
      expect(entity.hasComponent(GravitationalBody as any)).toBe(true);

      const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
      expect(celestial.bodyType).toBe("star");
      expect(celestial.mass).toBe(1.989e30); // Solar mass
      expect(celestial.temperature).toBe(5778); // Solar temperature
    });

    it("creates entity for planet type", () => {
      const params = {
        shape: "planet",
        position: { x: 1.5e11, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        velocity: { x: 0, y: 30000, z: 0 },
      };

      const entity = service.createPhysicsObject(params as any);

      const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
      const position = entity.getComponent(Position as any) as Position;
      const velocity = entity.getComponent(Velocity as any) as Velocity;
      const gravitational = entity.getComponent(GravitationalBody as any) as GravitationalBody;

      expect(celestial.bodyType).toBe("planet");
      expect(celestial.mass).toBe(5.972e24); // Earth mass
      expect(celestial.albedo).toBe(0.3); // Earth albedo
      expect(position.x).toBe(1.5e11);
      expect(velocity.linearY).toBe(30000);
      expect(gravitational.affectedByGravity).toBe(true);
      expect(gravitational.exertsGravity).toBe(true);
    });

    it("creates entity for moon type", () => {
      const params = {
        shape: "moon",
        position: { x: 3.844e8, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };

      const entity = service.createPhysicsObject(params as any);

      const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
      expect(celestial.bodyType).toBe("moon");
      expect(celestial.mass).toBe(7.342e22); // Lunar mass
      expect(celestial.albedo).toBe(0.12); // Lunar albedo
    });

    it("creates entity for asteroid type", () => {
      const params = {
        shape: "asteroid",
        position: { x: 1e9, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };

      const entity = service.createPhysicsObject(params as any);

      const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
      expect(celestial.bodyType).toBe("asteroid");
      expect(celestial.mass).toBe(1e18); // Small asteroid mass
      expect(celestial.albedo).toBe(0.1); // Typical asteroid albedo
    });

    it("applies custom name when provided", () => {
      const params = {
        shape: "planet",
        name: "CustomPlanet",
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };

      const entity = service.createPhysicsObject(params as any);
      const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;

      expect(celestial.name).toBe("CustomPlanet");
    });

    it("generates default name when not provided", () => {
      const params = {
        shape: "planet",
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };

      const entity = service.createPhysicsObject(params as any);
      const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;

      expect(celestial.name).toMatch(/^planet-\d+$/);
    });
  });

  describe("createFromUIState", () => {
    it("ignores unsupported kinds", () => {
      const state = { shape: "cube", kind: "cube" };

      service.createFromUIState(state, mockWorld);

      expect(mockWorld.addEntity).not.toHaveBeenCalled();
    });

    it("creates individual celestial body from UI state", () => {
      const state = {
        shape: "planet",
        name: "TestPlanet",
        mass: 1e25,
        radius: 1e7,
        position: { x: 100, y: 200, z: 300 },
        velocity: { x: 10, y: 20, z: 30 },
      };

      service.createFromUIState(state, mockWorld);

      expect(mockWorld.addEntity).toHaveBeenCalledTimes(1);
      const entity = mockWorld.addEntity.mock.calls[0][0] as Entity;

      expect(entity).toBeInstanceOf(Entity);

      const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
      const position = entity.getComponent(Position as any) as Position;
      const velocity = entity.getComponent(Velocity as any) as Velocity;

      expect(celestial.name).toBe("TestPlanet");
      expect(celestial.mass).toBe(1e25);
      expect(celestial.radius).toBe(1e7);
      expect(position.x).toBe(100);
      expect(position.y).toBe(200);
      expect(position.z).toBe(300);
      expect(velocity.linearX).toBe(10);
      expect(velocity.linearY).toBe(20);
      expect(velocity.linearZ).toBe(30);
    });

    it("creates extended solar system when kind is solar-system", () => {
      const state = { shape: "solar-system" };

      service.createFromUIState(state, mockWorld);

      expect(mockWorld.addEntity).toHaveBeenCalledTimes(10); // Sun + 8 planets + Luna

      // Verify that entities have correct names
      const addedEntities = mockWorld.addEntity.mock.calls.map((call) => call[0] as Entity);
      const names = addedEntities.map((entity) => {
        const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
        return celestial.name;
      });

      expect(names).toContain("sun");
      expect(names).toContain("earth");
      expect(names).toContain("mars");
      expect(names).toContain("mercury");
      expect(names).toContain("venus");
      expect(names).toContain("jupiter");
      expect(names).toContain("saturn");
      expect(names).toContain("uranus");
      expect(names).toContain("neptune");
      expect(names).toContain("luna");
    });

    it("uses fallback defaults for missing properties", () => {
      const state = {
        shape: "planet",
        // No position, velocity, etc. specified
      };

      service.createFromUIState(state, mockWorld);

      expect(mockWorld.addEntity).toHaveBeenCalledTimes(1);
      const entity = mockWorld.addEntity.mock.calls[0][0] as Entity;

      const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
      const position = entity.getComponent(Position as any) as Position;
      const velocity = entity.getComponent(Velocity as any) as Velocity;

      expect(celestial.mass).toBe(5.972e24); // Earth mass default
      expect(celestial.radius).toBe(6.371e6); // Earth radius default
      expect(position.x).toBe(0);
      expect(position.y).toBe(0);
      expect(position.z).toBe(0);
      expect(velocity.linearX).toBe(0);
      expect(velocity.linearY).toBe(0);
      expect(velocity.linearZ).toBe(0);
    });

    it("handles errors gracefully", () => {
      // Mock console.warn to suppress expected error logs during test
      const consoleSpy = jest.spyOn(console, "warn").mockImplementation(() => {});

      const state = {
        shape: "planet",
        mass: -1, // Invalid mass that should cause error
      };

      // Should not throw
      expect(() => service.createFromUIState(state, mockWorld)).not.toThrow();

      // Should not add entity on error
      expect(mockWorld.addEntity).not.toHaveBeenCalled();

      // Verify the warning was logged (but suppressed)
      expect(consoleSpy).toHaveBeenCalledWith("SolarSystemCreationService: Failed to create from UI state", expect.any(Error));

      // Restore console.warn
      consoleSpy.mockRestore();
    });
  });

  describe("getInternalService", () => {
    it("provides access to internal entity creation service", () => {
      const internalService = service.getInternalService();

      expect(internalService).toBeDefined();
      expect(typeof internalService.createCelestialBodyEntity).toBe("function");
      expect(typeof internalService.createBasicSolarSystem).toBe("function");
    });
  });
});
