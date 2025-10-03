import { Entity } from "@core/Entity";
import { CelestialBody } from "@plugins/solar-system/components/CelestialBody";
import { GravitationalBody } from "@plugins/solar-system/components/GravitationalBody";
import { OrbitalElements } from "@plugins/solar-system/components/OrbitalElements";
import { Position } from "@plugins/solar-system/components/Position";
import { Rotation } from "@plugins/solar-system/components/Rotation";
import { Velocity } from "@plugins/solar-system/components/Velocity";
import { CelestialBodyConfig, SolarSystemEntityCreationService } from "@plugins/solar-system/services/SolarSystemEntityCreationService";

describe("SolarSystemEntityCreationService", () => {
  let service: SolarSystemEntityCreationService;

  beforeEach(() => {
    service = new SolarSystemEntityCreationService();
  });

  describe("createCelestialBodyEntity", () => {
    it("creates entity with all required components", () => {
      const config: CelestialBodyConfig = {
        name: "TestPlanet",
        mass: 5.972e24,
        radius: 6.371e6,
        bodyType: "planet",
        position: { x: 1000, y: 2000, z: 3000 },
        velocity: { x: 10, y: 20, z: 30 },
      };

      const entity = service.createCelestialBodyEntity(config);

      expect(entity).toBeInstanceOf(Entity);
      expect(entity.hasComponent(CelestialBody as any)).toBe(true);
      expect(entity.hasComponent(Position as any)).toBe(true);
      expect(entity.hasComponent(Velocity as any)).toBe(true);
      expect(entity.hasComponent(Rotation as any)).toBe(true);
      expect(entity.hasComponent(GravitationalBody as any)).toBe(true);
    });

    it("creates entity with correct celestial body properties", () => {
      const config: CelestialBodyConfig = {
        name: "TestStar",
        mass: 1.989e30,
        radius: 6.96e8,
        bodyType: "star",
        temperature: 5778,
        albedo: 0.1,
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      };

      const entity = service.createCelestialBodyEntity(config);
      const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;

      expect(celestial.name).toBe("TestStar");
      expect(celestial.mass).toBe(1.989e30);
      expect(celestial.radius).toBe(6.96e8);
      expect(celestial.bodyType).toBe("star");
      expect(celestial.temperature).toBe(5778);
      expect(celestial.albedo).toBe(0.1);
    });

    it("creates entity with correct position component", () => {
      const config: CelestialBodyConfig = {
        name: "TestBody",
        mass: 1e24,
        radius: 1e6,
        bodyType: "planet",
        position: { x: 100, y: 200, z: 300 },
        velocity: { x: 1, y: 2, z: 3 },
      };

      const entity = service.createCelestialBodyEntity(config);
      const position = entity.getComponent(Position as any) as Position;

      expect(position.x).toBe(100);
      expect(position.y).toBe(200);
      expect(position.z).toBe(300);
    });

    it("creates entity with correct velocity component", () => {
      const config: CelestialBodyConfig = {
        name: "TestBody",
        mass: 1e24,
        radius: 1e6,
        bodyType: "planet",
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 10, y: 20, z: 30 },
      };

      const entity = service.createCelestialBodyEntity(config);
      const velocity = entity.getComponent(Velocity as any) as Velocity;

      expect(velocity.linearX).toBe(10);
      expect(velocity.linearY).toBe(20);
      expect(velocity.linearZ).toBe(30);
      expect(velocity.angularX).toBe(0);
      expect(velocity.angularY).toBe(0);
      expect(velocity.angularZ).toBe(0);
    });

    it("creates entity with default rotation when not specified", () => {
      const config: CelestialBodyConfig = {
        name: "TestBody",
        mass: 1e24,
        radius: 1e6,
        bodyType: "planet",
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      };

      const entity = service.createCelestialBodyEntity(config);
      const rotation = entity.getComponent(Rotation as any) as Rotation;

      expect(rotation.x).toBe(0);
      expect(rotation.y).toBe(0);
      expect(rotation.z).toBe(0);
      expect(rotation.w).toBe(1); // Identity quaternion
    });

    it("creates entity with custom rotation when specified", () => {
      const config: CelestialBodyConfig = {
        name: "TestBody",
        mass: 1e24,
        radius: 1e6,
        bodyType: "planet",
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        rotation: { x: 0.1, y: 0.2, z: 0.3, w: 0.9 },
      };

      const entity = service.createCelestialBodyEntity(config);
      const rotation = entity.getComponent(Rotation as any) as Rotation;

      expect(rotation.x).toBe(0.1);
      expect(rotation.y).toBe(0.2);
      expect(rotation.z).toBe(0.3);
      expect(rotation.w).toBe(0.9);
    });

    it("creates entity with default gravitational properties", () => {
      const config: CelestialBodyConfig = {
        name: "TestBody",
        mass: 1e24,
        radius: 1e6,
        bodyType: "planet",
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      };

      const entity = service.createCelestialBodyEntity(config);
      const gravitational = entity.getComponent(GravitationalBody as any) as GravitationalBody;

      expect(gravitational.affectedByGravity).toBe(true);
      expect(gravitational.exertsGravity).toBe(true);
    });

    it("creates entity with custom gravitational properties", () => {
      const config: CelestialBodyConfig = {
        name: "TestBody",
        mass: 1e24,
        radius: 1e6,
        bodyType: "planet",
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        affectedByGravity: false,
        exertsGravity: true,
      };

      const entity = service.createCelestialBodyEntity(config);
      const gravitational = entity.getComponent(GravitationalBody as any) as GravitationalBody;

      expect(gravitational.affectedByGravity).toBe(false);
      expect(gravitational.exertsGravity).toBe(true);
    });

    it("creates entity with orbital elements when provided", () => {
      const config: CelestialBodyConfig = {
        name: "TestBody",
        mass: 1e24,
        radius: 1e6,
        bodyType: "planet",
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        orbitalElements: {
          semiMajorAxis: 1.5e11,
          eccentricity: 0.1,
          inclination: 0.05,
          longitudeOfAscendingNode: 0.1,
          argumentOfPeriapsis: 0.2,
          meanAnomaly: 0.3,
        },
      };

      const entity = service.createCelestialBodyEntity(config);
      expect(entity.hasComponent(OrbitalElements as any)).toBe(true);

      const orbital = entity.getComponent(OrbitalElements as any) as OrbitalElements;
      expect(orbital.semiMajorAxis).toBe(1.5e11);
      expect(orbital.eccentricity).toBe(0.1);
      expect(orbital.inclination).toBe(0.05);
    });

    it("does not add orbital elements when not provided", () => {
      const config: CelestialBodyConfig = {
        name: "TestBody",
        mass: 1e24,
        radius: 1e6,
        bodyType: "planet",
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      };

      const entity = service.createCelestialBodyEntity(config);
      expect(entity.hasComponent(OrbitalElements as any)).toBe(false);
    });
  });

  describe("configuration validation", () => {
    it("throws error for empty name", () => {
      const config: CelestialBodyConfig = {
        name: "",
        mass: 1e24,
        radius: 1e6,
        bodyType: "planet",
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      };

      expect(() => service.createCelestialBodyEntity(config)).toThrow("CelestialBodyConfig: name must be non-empty string");
    });

    it("throws error for negative mass", () => {
      const config: CelestialBodyConfig = {
        name: "TestBody",
        mass: -1,
        radius: 1e6,
        bodyType: "planet",
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      };

      expect(() => service.createCelestialBodyEntity(config)).toThrow("CelestialBodyConfig: mass must be > 0");
    });

    it("throws error for negative radius", () => {
      const config: CelestialBodyConfig = {
        name: "TestBody",
        mass: 1e24,
        radius: -1,
        bodyType: "planet",
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      };

      expect(() => service.createCelestialBodyEntity(config)).toThrow("CelestialBodyConfig: radius must be > 0");
    });

    it("throws error for invalid body type", () => {
      const config: any = {
        name: "TestBody",
        mass: 1e24,
        radius: 1e6,
        bodyType: "invalid",
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      };

      expect(() => service.createCelestialBodyEntity(config)).toThrow("CelestialBodyConfig: bodyType must be 'star', 'planet', 'moon', or 'asteroid'");
    });

    it("throws error for negative temperature", () => {
      const config: CelestialBodyConfig = {
        name: "TestBody",
        mass: 1e24,
        radius: 1e6,
        bodyType: "star",
        temperature: -100,
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      };

      expect(() => service.createCelestialBodyEntity(config)).toThrow("CelestialBodyConfig: temperature must be >= 0");
    });

    it("throws error for invalid albedo", () => {
      const config: CelestialBodyConfig = {
        name: "TestBody",
        mass: 1e24,
        radius: 1e6,
        bodyType: "planet",
        albedo: 1.5,
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      };

      expect(() => service.createCelestialBodyEntity(config)).toThrow("CelestialBodyConfig: albedo must be in [0,1]");
    });

    it("throws error for invalid orbital eccentricity", () => {
      const config: CelestialBodyConfig = {
        name: "TestBody",
        mass: 1e24,
        radius: 1e6,
        bodyType: "planet",
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        orbitalElements: {
          semiMajorAxis: 1.5e11,
          eccentricity: 1.5, // Invalid: >= 1
          inclination: 0.05,
          longitudeOfAscendingNode: 0.1,
          argumentOfPeriapsis: 0.2,
          meanAnomaly: 0.3,
        },
      };

      expect(() => service.createCelestialBodyEntity(config)).toThrow("CelestialBodyConfig: orbital eccentricity must be in [0,1)");
    });
  });

  describe("createCelestialBodyEntities", () => {
    it("creates multiple entities from configurations", () => {
      const configs: CelestialBodyConfig[] = [
        {
          name: "Body1",
          mass: 1e24,
          radius: 1e6,
          bodyType: "planet",
          position: { x: 0, y: 0, z: 0 },
          velocity: { x: 0, y: 0, z: 0 },
        },
        {
          name: "Body2",
          mass: 2e24,
          radius: 2e6,
          bodyType: "moon",
          position: { x: 100, y: 0, z: 0 },
          velocity: { x: 0, y: 10, z: 0 },
        },
      ];

      const entities = service.createCelestialBodyEntities(configs);

      expect(entities).toHaveLength(2);
      expect(entities[0]).toBeInstanceOf(Entity);
      expect(entities[1]).toBeInstanceOf(Entity);

      const celestial1 = entities[0].getComponent(CelestialBody as any) as CelestialBody;
      const celestial2 = entities[1].getComponent(CelestialBody as any) as CelestialBody;

      expect(celestial1.name).toBe("Body1");
      expect(celestial2.name).toBe("Body2");
    });
  });

  describe("createBasicSolarSystem", () => {
    it("creates solar system with Sun, Earth, and Mars", () => {
      const entities = service.createBasicSolarSystem();

      expect(entities).toHaveLength(3);

      const names = entities.map((entity) => {
        const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
        return celestial.name;
      });

      expect(names).toContain("sun");
      expect(names).toContain("earth");
      expect(names).toContain("mars");
    });

    it("creates Sun with correct properties", () => {
      const entities = service.createBasicSolarSystem();
      const sunEntity = entities.find((entity) => {
        const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
        return celestial.name === "sun";
      });

      expect(sunEntity).toBeDefined();

      const celestial = sunEntity!.getComponent(CelestialBody as any) as CelestialBody;
      const position = sunEntity!.getComponent(Position as any) as Position;
      const velocity = sunEntity!.getComponent(Velocity as any) as Velocity;
      const gravitational = sunEntity!.getComponent(GravitationalBody as any) as GravitationalBody;

      expect(celestial.bodyType).toBe("star");
      expect(celestial.mass).toBe(1.989e30);
      expect(celestial.temperature).toBe(5778);
      expect(position.x).toBe(0);
      expect(position.y).toBe(0);
      expect(position.z).toBe(0);
      expect(velocity.linearX).toBe(0);
      expect(velocity.linearY).toBe(0);
      expect(velocity.linearZ).toBe(0);
      expect(gravitational.affectedByGravity).toBe(false);
      expect(gravitational.exertsGravity).toBe(true);
    });

    it("creates Earth with correct orbital position and velocity", () => {
      const entities = service.createBasicSolarSystem();
      const earthEntity = entities.find((entity) => {
        const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
        return celestial.name === "earth";
      });

      expect(earthEntity).toBeDefined();

      const celestial = earthEntity!.getComponent(CelestialBody as any) as CelestialBody;
      const position = earthEntity!.getComponent(Position as any) as Position;
      const velocity = earthEntity!.getComponent(Velocity as any) as Velocity;

      expect(celestial.bodyType).toBe("planet");
      expect(celestial.mass).toBe(5.972e24);
      expect(position.x).toBe(1.495978707e11); // 1 AU
      expect(position.y).toBe(0);
      expect(position.z).toBe(0);
      expect(velocity.linearX).toBe(0);
      expect(velocity.linearY).toBeGreaterThan(29000); // Approximately circular orbital velocity
      expect(velocity.linearZ).toBe(0);
    });

    it("all entities have required physics components", () => {
      const entities = service.createBasicSolarSystem();

      for (const entity of entities) {
        expect(entity.hasComponent(CelestialBody as any)).toBe(true);
        expect(entity.hasComponent(Position as any)).toBe(true);
        expect(entity.hasComponent(Velocity as any)).toBe(true);
        expect(entity.hasComponent(Rotation as any)).toBe(true);
        expect(entity.hasComponent(GravitationalBody as any)).toBe(true);
      }
    });
  });

  describe("createExtendedSolarSystem", () => {
    it("creates solar system with at least basic bodies", () => {
      const entities = service.createExtendedSolarSystem();

      expect(entities.length).toBeGreaterThanOrEqual(3); // At least Sun, Earth, Mars

      const names = entities.map((entity) => {
        const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
        return celestial.name;
      });

      expect(names).toContain("sun");
      expect(names).toContain("earth");
      expect(names).toContain("mars");
    });
  });
});
