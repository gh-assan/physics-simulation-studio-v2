import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { PhysicsCreationParamsBase } from "@interfaces/PhysicsCreationParams";
import { CelestialBodyConfig, SolarSystemEntityCreationService } from "./SolarSystemEntityCreationService";

/**
 * SolarSystemCreationService
 *
 * IEntityCreationService implementation for solar system celestial bodies.
 * Bridges the framework's entity creation interface with our specialized
 * solar system entity creation logic.
 *
 * This service supports creating:
 * - star: Central gravitational bodies (Sun)
 * - planet: Orbiting primary bodies (Earth, Mars, etc.)
 * - moon: Satellite bodies orbiting planets
 * - asteroid: Small irregular bodies
 * - solar-system: Creates a complete basic solar system
 */
export class SolarSystemCreationService implements IEntityCreationService {
  private internalService: SolarSystemEntityCreationService;

  constructor() {
    this.internalService = new SolarSystemEntityCreationService();
  }

  getName(): string {
    return "SolarSystemEntityCreation";
  }

  supports(kind: string): boolean {
    return ["star", "planet", "moon", "asteroid", "solar-system"].includes(kind);
  }

  /**
   * Create a physics-enabled celestial body entity
   */
  createPhysicsObject(params: PhysicsCreationParamsBase): Entity {
    // Convert physics creation params to celestial body config
    const config = this.convertParamsToConfig(params);
    return this.internalService.createCelestialBodyEntity(config);
  }

  /**
   * Create entities from UI state (Task24 UI Decoupling support)
   */
  createFromUIState(state: Record<string, any>, world: World): void {
    const kind = state.shape || state.kind || "planet";

    if (!this.supports(kind)) {
      return; // Not our responsibility
    }

    try {
      if (kind === "solar-system") {
        // Create entire solar system with all planets
        const entities = this.internalService.createExtendedSolarSystem();
        for (const entity of entities) {
          world.addEntity(entity);
        }
      } else {
        // Create individual celestial body
        const config = this.convertUIStateToConfig(state, kind);
        const entity = this.internalService.createCelestialBodyEntity(config);
        world.addEntity(entity);
      }
    } catch (error) {
      console.warn?.("SolarSystemCreationService: Failed to create from UI state", error);
    }
  }

  /**
   * Get the internal entity creation service for direct access
   */
  getInternalService(): SolarSystemEntityCreationService {
    return this.internalService;
  }

  /**
   * Convert standard physics creation params to celestial body config
   */
  private convertParamsToConfig(params: PhysicsCreationParamsBase): CelestialBodyConfig {
    const kind = params.shape as "star" | "planet" | "moon" | "asteroid";

    // Apply defaults based on celestial body type
    const defaults = this.getDefaultsForKind(kind);

    return {
      name: (params as any).name || `${kind}-${Date.now()}`,
      mass: defaults.mass,
      radius: defaults.radius,
      bodyType: kind,
      temperature: kind === "star" ? defaults.temperature : undefined,
      albedo: kind !== "star" ? defaults.albedo : undefined,
      position: {
        x: params.position.x,
        y: params.position.y,
        z: params.position.z,
      },
      velocity: {
        x: (params as any).velocity?.x || 0,
        y: (params as any).velocity?.y || 0,
        z: (params as any).velocity?.z || 0,
      },
      rotation: {
        x: params.rotation.x,
        y: params.rotation.y,
        z: params.rotation.z,
        w: params.rotation.w,
      },
      affectedByGravity: kind !== "star", // Stars typically don't move
      exertsGravity: true,
    };
  }

  /**
   * Convert UI state to celestial body config
   */
  private convertUIStateToConfig(state: Record<string, any>, kind: string): CelestialBodyConfig {
    const bodyType = kind as "star" | "planet" | "moon" | "asteroid";
    const defaults = this.getDefaultsForKind(bodyType);

    return {
      name: state.name || state.bodyName || `${bodyType}-${Date.now()}`,
      mass: state.mass || defaults.mass,
      radius: state.radius || defaults.radius,
      bodyType,
      temperature: bodyType === "star" ? state.temperature || defaults.temperature : undefined,
      albedo: bodyType !== "star" ? state.albedo || defaults.albedo : undefined,
      position: {
        x: state.position?.x || state.x || 0,
        y: state.position?.y || state.y || 0,
        z: state.position?.z || state.z || 0,
      },
      velocity: {
        x: state.velocity?.x || state.vx || 0,
        y: state.velocity?.y || state.vy || 0,
        z: state.velocity?.z || state.vz || 0,
      },
      rotation: {
        x: state.rotation?.x || 0,
        y: state.rotation?.y || 0,
        z: state.rotation?.z || 0,
        w: state.rotation?.w || 1,
      },
      affectedByGravity: state.affectedByGravity ?? bodyType !== "star",
      exertsGravity: state.exertsGravity ?? true,
    };
  }

  /**
   * Get default values for different celestial body types
   */
  private getDefaultsForKind(kind: "star" | "planet" | "moon" | "asteroid"): {
    mass: number;
    radius: number;
    temperature?: number;
    albedo?: number;
  } {
    switch (kind) {
      case "star":
        return {
          mass: 1.989e30, // Solar mass
          radius: 6.96e8, // Solar radius
          temperature: 5778, // Solar temperature
        };
      case "planet":
        return {
          mass: 5.972e24, // Earth mass
          radius: 6.371e6, // Earth radius
          albedo: 0.3, // Earth albedo
        };
      case "moon":
        return {
          mass: 7.342e22, // Lunar mass
          radius: 1.737e6, // Lunar radius
          albedo: 0.12, // Lunar albedo
        };
      case "asteroid":
        return {
          mass: 1e18, // Small asteroid mass
          radius: 1e3, // Small asteroid radius
          albedo: 0.1, // Typical asteroid albedo
        };
      default:
        return {
          mass: 1e24,
          radius: 1e6,
          albedo: 0.3,
        };
    }
  }
}
