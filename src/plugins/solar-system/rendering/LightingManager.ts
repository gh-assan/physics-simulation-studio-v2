/**
 * LightingManager
 * Manages dynamic solar illumination for the solar system simulation
 * Provides configuration-based approach for THREE.js pattern compliance
 */

import { DirectionalLightConfig, LightConfig } from "@interfaces/LightConfig";
import { CelestialBody } from "../components/CelestialBody";

export class LightingManager {
  private configCache: Map<string, LightConfig | null> = new Map();
  private activeLights: Set<string> = new Set();
  private disposed = false;

  /**
   * Get or create a lighting configuration for the specified celestial body
   */
  getLightConfigFor(bodyName: string, celestialBody: CelestialBody): LightConfig | null {
    if (this.disposed) {
      return null;
    }

    // Check cache first
    const cacheKey = `${bodyName}-${celestialBody.bodyType}`;
    if (this.configCache.has(cacheKey)) {
      return this.configCache.get(cacheKey)!;
    }

    // Only create light configurations for stellar bodies
    if (celestialBody.bodyType !== "star") {
      this.configCache.set(cacheKey, null);
      return null;
    }

    // Create stellar light configuration
    const config = this.createStellarLightConfig(bodyName, celestialBody);

    // Cache the configuration
    this.configCache.set(cacheKey, config);
    return config;
  }

  /**
   * Get ambient light configuration for general scene lighting
   */
  getAmbientLightConfig(): LightConfig {
    return {
      type: "ambient",
      color: 0x404040, // Dim ambient light
      intensity: 0.3,
    };
  }

  /**
   * Enhance scene lighting by adding/updating lights based on celestial body positions
   * This works by providing light configurations to the graphics manager
   *
   * @deprecated This method is not used in production code. Future implementations
   * should use RenderingContext.infrastructure for light management.
   */
  enhanceSceneLighting(entityId: string, celestialBody: CelestialBody, position: { x: number; y: number; z: number }, graphicsManager: any): void {
    if (this.disposed) return;

    const config = this.getLightConfigFor(celestialBody.name, celestialBody);
    if (!config || celestialBody.bodyType !== "star" || config.type !== "directional") return;

    const lightId = `${entityId}-light`;
    const lightConfig: DirectionalLightConfig = {
      ...config,
      position: position,
      target: { x: 0, y: 0, z: 0 }, // Point towards origin (center of solar system)
    };

    // Add or update light in graphics manager
    if (this.activeLights.has(lightId)) {
      // Update existing light
      graphicsManager.updateLight(lightId, lightConfig);
    } else {
      // Add new light
      graphicsManager.addLight(lightId, lightConfig);
      this.activeLights.add(lightId);
    }
  }

  /**
   * Create stellar light configuration (Sun, stars) with directional properties
   */
  private createStellarLightConfig(bodyName: string, celestialBody: CelestialBody): DirectionalLightConfig {
    // Base stellar light intensity depends on mass (larger stars are brighter)
    const baseIntensity = Math.min(celestialBody.mass / 1.989e30, 2.0); // Normalized to Sun mass

    return {
      type: "directional",
      color: this.getStellarColor(bodyName),
      intensity: Math.max(baseIntensity * 1.5, 0.8), // Ensure minimum visibility
      position: { x: 0, y: 0, z: 0 }, // Will be updated in enhanceSceneLighting
      target: { x: 0, y: 0, z: 0 }, // Will be updated in enhanceSceneLighting
      castShadow: true,
      shadow: {
        mapSize: { width: 2048, height: 2048 },
        camera: {
          left: -500,
          right: 500,
          top: 500,
          bottom: -500,
          near: 0.5,
          far: 2000,
        },
      },
    };
  }

  /**
   * Get stellar color based on body name and type
   */
  private getStellarColor(bodyName: string): number {
    const colors: Record<string, number> = {
      sun: 0xffffff, // White light
      "proxima-centauri": 0xffccaa, // Red dwarf - warm orange
      "alpha-centauri": 0xffffcc, // Yellow-white
      sirius: 0xccddff, // Blue-white
    };

    return colors[bodyName.toLowerCase()] || 0xffffff; // Default to white
  }

  /**
   * Dispose of all cached configurations and cleanup resources
   *
   * @deprecated The graphicsManager parameter is deprecated. Future implementations
   * should use RenderingContext.infrastructure for light management.
   */
  dispose(graphicsManager?: any): void {
    if (this.disposed) return;

    // Phase 31.D: Clean up lights from graphics manager
    if (graphicsManager) {
      for (const lightId of this.activeLights) {
        try {
          graphicsManager.removeLight(lightId);
        } catch (_error) {
          // Ignore cleanup errors
        }
      }
    }

    this.configCache.clear();
    this.activeLights.clear();
    this.disposed = true;
  }

  // Test helpers (only available in test environment)
  __test_getCacheSize(): number {
    if (process.env.NODE_ENV === "test") {
      return this.configCache.size;
    }
    return 0;
  }
}
