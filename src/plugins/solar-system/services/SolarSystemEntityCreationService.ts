import { Entity } from "@core/Entity";
import { CelestialBody } from "@plugins/solar-system/components/CelestialBody";
import { GravitationalBody } from "@plugins/solar-system/components/GravitationalBody";
import { OrbitalElements } from "@plugins/solar-system/components/OrbitalElements";
import { Position } from "@plugins/solar-system/components/Position";
import { Rotation } from "@plugins/solar-system/components/Rotation";
import { Velocity } from "@plugins/solar-system/components/Velocity";

/**
 * Configuration for creating a celestial body entity
 */
export interface CelestialBodyConfig {
  name: string;
  mass: number; // kg
  radius: number; // meters
  bodyType: "star" | "planet" | "moon" | "asteroid";
  parent?: string; // Parent body for moons
  temperature?: number; // Kelvin (for stars)
  albedo?: number; // Reflectivity 0-1

  // Initial position and velocity
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number; w: number };

  // Gravitational properties
  affectedByGravity?: boolean;
  exertsGravity?: boolean;

  // Orbital elements (optional - for future orbital mechanics)
  orbitalElements?: {
    semiMajorAxis: number; // meters
    eccentricity: number; // 0-1
    inclination: number; // radians
    longitudeOfAscendingNode: number; // radians
    argumentOfPeriapsis: number; // radians
    meanAnomaly: number; // radians
  };
}

/**
 * SolarSystemEntityCreationService
 *
 * Service responsible for creating ECS entities from celestial body configurations.
 * Follows the pattern established in rigid body plugin for entity management.
 *
 * Responsibilities:
 * - Convert configuration objects to ECS entities with proper components
 * - Validate configuration parameters
 * - Apply default values for optional properties
 * - Support batch entity creation for solar system initialization
 */
export class SolarSystemEntityCreationService {
  /**
   * Create a single celestial body entity from configuration
   */
  createCelestialBodyEntity(config: CelestialBodyConfig): Entity {
    this.validateConfig(config);

    const entity = new Entity();

    // Add core celestial body component
    const celestialBody = new CelestialBody(config.name, config.mass, config.radius, config.bodyType, config.parent, config.temperature, config.albedo);
    entity.addComponent(celestialBody);

    // Add position component
    const position = new Position(config.position.x, config.position.y, config.position.z);
    entity.addComponent(position);

    // Add velocity component
    const velocity = new Velocity(
      config.velocity.x,
      config.velocity.y,
      config.velocity.z,
      0, // angularX
      0, // angularY
      0 // angularZ
    );
    entity.addComponent(velocity);

    // Add rotation component (default to identity if not specified)
    const rotation = new Rotation(config.rotation?.x ?? 0, config.rotation?.y ?? 0, config.rotation?.z ?? 0, config.rotation?.w ?? 1);
    entity.addComponent(rotation);

    // Add gravitational body component
    const gravitationalBody = new GravitationalBody(config.affectedByGravity ?? true, config.exertsGravity ?? true);
    entity.addComponent(gravitationalBody);

    // Add orbital elements if provided
    if (config.orbitalElements) {
      const orbitalElements = new OrbitalElements(
        config.orbitalElements.semiMajorAxis,
        config.orbitalElements.eccentricity,
        config.orbitalElements.inclination,
        config.orbitalElements.longitudeOfAscendingNode,
        config.orbitalElements.argumentOfPeriapsis,
        config.orbitalElements.meanAnomaly
      );
      entity.addComponent(orbitalElements);
    }

    return entity;
  }

  /**
   * Create multiple celestial body entities from configurations
   */
  createCelestialBodyEntities(configs: CelestialBodyConfig[]): Entity[] {
    return configs.map((config) => this.createCelestialBodyEntity(config));
  }

  /**
   * Create a basic solar system with Sun, Earth, and Mars
   * Uses the same physical constants from the existing plugin
   */
  createBasicSolarSystem(): Entity[] {
    // Physical constants from existing plugin
    const G = 6.6743e-11;
    const MASS_SUN = 1.989e30;
    const MASS_EARTH = 5.972e24;
    const MASS_MARS = 6.4171e23;
    const AU = 1.495978707e11;

    // Calculate circular orbital velocities
    const earthSpeed = Math.sqrt((G * MASS_SUN) / AU);
    const marsSemiMajor = 1.523679 * AU;
    const marsSpeed = Math.sqrt((G * MASS_SUN) / marsSemiMajor);

    const configs: CelestialBodyConfig[] = [
      // Sun at origin
      {
        name: "sun",
        mass: MASS_SUN,
        radius: 6.96e8, // Solar radius in meters
        bodyType: "star",
        temperature: 5778, // Solar surface temperature in Kelvin
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        affectedByGravity: false, // Sun is typically fixed
        exertsGravity: true,
      },
      // Earth in circular orbit
      {
        name: "earth",
        mass: MASS_EARTH,
        radius: 6.371e6, // Earth radius in meters
        bodyType: "planet",
        albedo: 0.3, // Earth's average albedo
        position: { x: AU, y: 0, z: 0 },
        velocity: { x: 0, y: earthSpeed, z: 0 },
        affectedByGravity: true,
        exertsGravity: true,
      },
      // Mars in circular orbit
      {
        name: "mars",
        mass: MASS_MARS,
        radius: 3.3895e6, // Mars radius in meters
        bodyType: "planet",
        albedo: 0.25, // Mars albedo
        position: { x: marsSemiMajor, y: 0, z: 0 },
        velocity: { x: 0, y: marsSpeed, z: 0 },
        affectedByGravity: true,
        exertsGravity: true,
      },
    ];

    return this.createCelestialBodyEntities(configs);
  }

  /**
   * Create an extended solar system with additional planets
   */
  createExtendedSolarSystem(): Entity[] {
    const basicSystem = this.createBasicSolarSystem();

    // TODO: Add additional planets (Mercury, Venus, Jupiter, Saturn, etc.)
    // For now, return the basic system
    return basicSystem;
  }

  /**
   * Validate celestial body configuration
   */
  private validateConfig(config: CelestialBodyConfig): void {
    if (!config.name || config.name.trim().length === 0) {
      throw new Error("CelestialBodyConfig: name must be non-empty string");
    }

    if (config.mass <= 0) {
      throw new Error("CelestialBodyConfig: mass must be > 0");
    }

    if (config.radius <= 0) {
      throw new Error("CelestialBodyConfig: radius must be > 0");
    }

    if (!["star", "planet", "moon", "asteroid"].includes(config.bodyType)) {
      throw new Error("CelestialBodyConfig: bodyType must be 'star', 'planet', 'moon', or 'asteroid'");
    }

    if (config.temperature !== undefined && config.temperature < 0) {
      throw new Error("CelestialBodyConfig: temperature must be >= 0");
    }

    if (config.albedo !== undefined && (config.albedo < 0 || config.albedo > 1)) {
      throw new Error("CelestialBodyConfig: albedo must be in [0,1]");
    }

    // Validate orbital elements if provided
    if (config.orbitalElements) {
      const { semiMajorAxis, eccentricity, inclination } = config.orbitalElements;

      if (semiMajorAxis <= 0) {
        throw new Error("CelestialBodyConfig: orbital semiMajorAxis must be > 0");
      }

      if (eccentricity < 0 || eccentricity >= 1) {
        throw new Error("CelestialBodyConfig: orbital eccentricity must be in [0,1)");
      }

      if (inclination < 0 || inclination > Math.PI) {
        throw new Error("CelestialBodyConfig: orbital inclination must be in [0,π]");
      }
    }
  }
}
