/**
 * TextureManager Test Suite
 * Tests for Phase 3A texture configuration functionality
 */

import { CelestialBody } from "../../components/CelestialBody";
import { TextureConfig, TextureManager } from "../../rendering/TextureManager";

describe("TextureManager", () => {
  let textureManager: TextureManager;

  beforeEach(() => {
    textureManager = new TextureManager();
  });

  afterEach(() => {
    textureManager.dispose();
  });

  describe("Configuration Loading", () => {
    it("should load texture configurations for known celestial bodies", () => {
      const celestialBody = new CelestialBody("earth", 5.972e24, 6.371e6, "planet");

      const config = textureManager.getTextureConfigFor("earth", celestialBody);

      expect(config).toBeDefined();
      expect(config!.url).toContain("data:image/png;base64");
      expect(config!.type).toBe("diffuse");
    });

    it("should return null for unknown celestial bodies", () => {
      const celestialBody = new CelestialBody("unknown-planet", 1e24, 1e6, "planet");

      const config = textureManager.getTextureConfigFor("unknown-planet", celestialBody);

      expect(config).toBeNull();
    });

    it("should cache configurations to avoid reloading", () => {
      const celestialBody = new CelestialBody("mars", 6.4171e23, 3.3895e6, "planet");

      const config1 = textureManager.getTextureConfigFor("mars", celestialBody);
      const config2 = textureManager.getTextureConfigFor("mars", celestialBody);

      expect(config1).toBe(config2); // Same reference (cached)
    });
  });

  describe("Configuration Registry", () => {
    it("should have predefined configurations for major celestial bodies", () => {
      const registry = textureManager.getTextureRegistry();

      expect(registry).toHaveProperty("sun");
      expect(registry).toHaveProperty("earth");
      expect(registry).toHaveProperty("mars");
      expect(registry).toHaveProperty("jupiter");

      // Check configuration structure
      expect(registry.earth).toHaveProperty("url");
      expect(registry.earth).toHaveProperty("type");
      expect(registry.earth.type).toBe("diffuse");
    });

    it("should support different texture types", () => {
      const registry = textureManager.getTextureRegistry();

      // Sun should have emissive texture type
      expect(registry.sun.type).toBe("emissive");

      // Planets should have diffuse texture type
      expect(registry.earth.type).toBe("diffuse");
      expect(registry.mars.type).toBe("diffuse");
    });
  });

  describe("Resource Management", () => {
    it("should dispose of all cached configurations when requested", () => {
      const mockConfig: TextureConfig = {
        url: "test-url",
        type: "diffuse",
      };

      // Manually add configuration to cache for testing
      textureManager.__test_addToCache("test-texture", mockConfig);
      expect(textureManager.__test_getCacheSize()).toBe(1);

      textureManager.dispose();

      expect(textureManager.__test_getCacheSize()).toBe(0);
    });

    it("should return null after disposal", () => {
      const celestialBody = new CelestialBody("earth", 5.972e24, 6.371e6, "planet");

      textureManager.dispose();

      const config = textureManager.getTextureConfigFor("earth", celestialBody);

      expect(config).toBeNull();
    });

    it("should not crash on multiple dispose calls", () => {
      expect(() => {
        textureManager.dispose();
        textureManager.dispose();
        textureManager.dispose();
      }).not.toThrow();
    });
  });

  describe("Configuration Validation", () => {
    it("should provide valid base64 URLs for known bodies", () => {
      const celestialBody = new CelestialBody("sun", 1.989e30, 6.96e8, "star");

      const config = textureManager.getTextureConfigFor("sun", celestialBody);

      expect(config).toBeDefined();
      expect(config!.url).toMatch(/^data:image\/png;base64,/);
    });

    it("should provide appropriate texture types for different body types", () => {
      const sun = new CelestialBody("sun", 1.989e30, 6.96e8, "star");
      const earth = new CelestialBody("earth", 5.972e24, 6.371e6, "planet");

      const sunConfig = textureManager.getTextureConfigFor("sun", sun);
      const earthConfig = textureManager.getTextureConfigFor("earth", earth);

      expect(sunConfig!.type).toBe("emissive");
      expect(earthConfig!.type).toBe("diffuse");
    });
  });
});
