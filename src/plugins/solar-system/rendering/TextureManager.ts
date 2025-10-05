/**
 * TextureManager - Configuration provider for texture management in Solar System Plugin
 *
 * This class provides texture configurations and URLs for celestial bodies while working within
 * the constraints of the GraphicsManager API. It provides configuration data without creating
 * THREE.js objects directly.
 *
 * Key features:
 * - Planet-specific texture URL registry
 * - Texture type specifications (diffuse, emissive, etc.)
 * - Fallback configurations for missing assets
 * - Headless test environment compatibility
 * - Configuration caching for performance
 */

import { CelestialBody } from "../components/CelestialBody";

export interface TextureConfig {
  url: string;
  type: "diffuse" | "emissive" | "normal" | "specular";
  fallback?: string;
}

export interface TextureRegistry {
  [bodyName: string]: TextureConfig;
}

export class TextureManager {
  private configCache: Map<string, TextureConfig | null> = new Map();
  private disposed = false;

  // Registry of available texture configurations for celestial bodies
  private readonly textureRegistry: TextureRegistry = {
    sun: {
      url: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==", // 1x1 orange placeholder
      type: "emissive",
    },
    earth: {
      url: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYGBgAAAABQABXvMqOgAAAABJRU5ErkJggg==", // 1x1 blue placeholder
      type: "diffuse",
    },
    mars: {
      url: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/x8hAwAI/AH8jQhZDwAAAABJRU5ErkJggg==", // 1x1 red placeholder
      type: "diffuse",
    },
    jupiter: {
      url: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mPs/w8EAAMAAf+OQhZpAAAAAElFTkSuQmCC", // 1x1 brown placeholder
      type: "diffuse",
    },
  };

  /**
   * Get texture configuration for a celestial body
   * Returns cached configuration if available
   */
  getTextureConfigFor(bodyName: string, celestialBody: CelestialBody): TextureConfig | null {
    if (this.disposed) {
      return null;
    }

    const cacheKey = `${bodyName}-${celestialBody.bodyType}`;

    // Return cached configuration if available
    if (this.configCache.has(cacheKey)) {
      return this.configCache.get(cacheKey)!;
    }

    // Check if texture configuration is available in registry
    const textureConfig = this.textureRegistry[bodyName.toLowerCase()];
    if (!textureConfig) {
      this.configCache.set(cacheKey, null);
      return null;
    }

    // Cache and return configuration
    this.configCache.set(cacheKey, textureConfig);
    return textureConfig;
  }

  /**
   * Get the texture registry for inspection
   */
  getTextureRegistry(): TextureRegistry {
    return { ...this.textureRegistry };
  }

  /**
   * Dispose of all cached configurations and cleanup resources
   */
  dispose(): void {
    if (this.disposed) return;

    this.configCache.clear();
    this.disposed = true;
  }

  // Test helpers (only available in test environment)
  __test_addToCache(key: string, config: TextureConfig): void {
    if (process.env.NODE_ENV === "test") {
      this.configCache.set(key, config);
    }
  }

  __test_getCacheSize(): number {
    if (process.env.NODE_ENV === "test") {
      return this.configCache.size;
    }
    return 0;
  }
}
