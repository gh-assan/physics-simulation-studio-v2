/**
 * MaterialManager Test Suite
 * Tests for Phase 3A material configuration functionality
 */

import { CelestialBody } from "../../components/CelestialBody";
import { MaterialManager } from "../../rendering/MaterialManager";

describe("MaterialManager", () => {
  let materialManager: MaterialManager;

  beforeEach(() => {
    materialManager = new MaterialManager();
  });

  afterEach(() => {
    materialManager.dispose();
  });

  describe("Configuration Creation", () => {
    it("should create a basic configuration for unknown celestial bodies", () => {
      const celestialBody = new CelestialBody("unknown-planet", 1e24, 1e6, "planet");

      const config = materialManager.getMaterialConfigFor("unknown-planet", celestialBody);

      expect(config).toBeDefined();
      expect(config.color).toBeDefined();
      expect(typeof config.color).toBe("number");
    });

    it("should create enhanced configurations for known planets", () => {
      const celestialBody = new CelestialBody("earth", 5.972e24, 6.371e6, "planet");

      const config = materialManager.getMaterialConfigFor("earth", celestialBody);

      expect(config).toBeDefined();
      expect(config.color).toBe(0x4f94cd); // Earth blue
      expect(config.textureUrl).toBeDefined();
      expect(config.textureType).toBe("diffuse");
    });

    it("should create emissive configurations for stars", () => {
      const celestialBody = new CelestialBody("sun", 1.989e30, 6.96e8, "star");

      const config = materialManager.getMaterialConfigFor("sun", celestialBody);

      expect(config).toBeDefined();
      expect(config.color).toBe(0xfdb813); // Solar yellow
      expect(config.emissive).toBe(0xff6600); // Orange glow
      expect(config.emissiveIntensity).toBe(0.3);
      expect(config.textureType).toBe("emissive");
    });

    it("should cache configurations to avoid recreation", () => {
      const celestialBody = new CelestialBody("mars", 6.4171e23, 3.3895e6, "planet");

      const config1 = materialManager.getMaterialConfigFor("mars", celestialBody);
      const config2 = materialManager.getMaterialConfigFor("mars", celestialBody);

      expect(config1).toBe(config2); // Same reference (cached)
    });
  });

  describe("Material Enhancement", () => {
    it("should enhance existing mesh materials", () => {
      const celestialBody = new CelestialBody("jupiter", 1.8982e27, 6.9911e7, "planet");

      // Mock mesh with material
      const mockMesh = {
        material: {
          color: { setHex: jest.fn() },
          emissive: { setHex: jest.fn() },
          needsUpdate: false,
        },
        userData: {} as any,
      };

      // Mock graphics manager
      const mockGraphicsManager = {
        getMesh: jest.fn().mockReturnValue(mockMesh),
      };

      materialManager.enhanceMesh("test-entity", celestialBody, mockGraphicsManager);

      expect(mockGraphicsManager.getMesh).toHaveBeenCalledWith("test-entity");
      expect(mockMesh.material.color.setHex).toHaveBeenCalledWith(0xd2691e); // Jupiter orange-brown
      expect(mockMesh.material.needsUpdate).toBe(true);
      expect(mockMesh.userData.enhanced).toBe(true);
      expect(mockMesh.userData.bodyType).toBe("planet");
    });

    it("should handle missing meshes gracefully", () => {
      const celestialBody = new CelestialBody("saturn", 5.6834e26, 5.8232e7, "planet");

      // Mock graphics manager that returns null
      const mockGraphicsManager = {
        getMesh: jest.fn().mockReturnValue(null),
      };

      expect(() => {
        materialManager.enhanceMesh("missing-entity", celestialBody, mockGraphicsManager);
      }).not.toThrow();
    });

    it("should handle meshes without materials gracefully", () => {
      const celestialBody = new CelestialBody("venus", 4.8675e24, 6.0518e6, "planet");

      // Mock mesh without material
      const mockMesh = {
        userData: {},
      };

      const mockGraphicsManager = {
        getMesh: jest.fn().mockReturnValue(mockMesh),
      };

      expect(() => {
        materialManager.enhanceMesh("test-entity", celestialBody, mockGraphicsManager);
      }).not.toThrow();
    });

    it("should enhance meshes with multi-material arrays", () => {
      const celestialBody = new CelestialBody("sun", 1.989e30, 6.96e8, "star");

      // Mock mesh with multi-material (array)
      const mat1 = {
        color: { setHex: jest.fn() },
        emissive: { setHex: jest.fn() },
        emissiveIntensity: 0,
        needsUpdate: false,
      } as any;
      const mat2 = {
        color: { setHex: jest.fn() },
        // No emissive on this one to verify safe skipping
        needsUpdate: false,
      } as any;
      const mockMesh = {
        material: [mat1, mat2],
        userData: {} as any,
      };

      const mockGraphicsManager = {
        getMesh: jest.fn().mockReturnValue(mockMesh),
      };

      materialManager.enhanceMesh("entity-1", celestialBody, mockGraphicsManager);

      expect(mockGraphicsManager.getMesh).toHaveBeenCalledWith("entity-1");
      // Both materials receive color updates
      expect(mat1.color.setHex).toHaveBeenCalledWith(0xfdb813);
      expect(mat2.color.setHex).toHaveBeenCalledWith(0xfdb813);
      // Only first material has emissive fields; ensure applied safely
      expect(mat1.emissive.setHex).toHaveBeenCalledWith(0xff6600);
      expect(mat1.emissiveIntensity).toBe(0.3);
      // needsUpdate set on both materials
      expect(mat1.needsUpdate).toBe(true);
      expect(mat2.needsUpdate).toBe(true);
      // Mesh-level markers
      expect(mockMesh.userData.enhanced).toBe(true);
      expect(mockMesh.userData.bodyType).toBe("star");
      expect(mockMesh.userData.materialConfig).toBeDefined();
    });

    it("should skip unsupported fields without throwing", () => {
      const celestialBody = new CelestialBody("venus", 4.8675e24, 6.0518e6, "planet");

      // Materials lacking some fields
      const matNoColor = { needsUpdate: false } as any;
      const matOnlyColor = { color: { setHex: jest.fn() }, needsUpdate: false } as any;
      const mockMesh = {
        material: [matNoColor, matOnlyColor],
        userData: {} as any,
      };
      const mockGraphicsManager = {
        getMesh: jest.fn().mockReturnValue(mockMesh),
      };

      expect(() => materialManager.enhanceMesh("entity-2", celestialBody, mockGraphicsManager)).not.toThrow();

      // matNoColor has no color -> should not attempt setHex
      expect((matNoColor.color && matNoColor.color.setHex) || undefined).toBeUndefined();
      // matOnlyColor should receive color
      expect(matOnlyColor.color.setHex).toHaveBeenCalledWith(0xffff00);
      // needsUpdate set on each
      expect(matNoColor.needsUpdate).toBe(true);
      expect(matOnlyColor.needsUpdate).toBe(true);
      // Mesh marked enhanced
      expect(mockMesh.userData.enhanced).toBe(true);
      expect(mockMesh.userData.bodyType).toBe("planet");
    });
  });

  describe("Planet-Specific Configurations", () => {
    it("should provide unique colors for different planets", () => {
      const earth = new CelestialBody("earth", 5.972e24, 6.371e6, "planet");
      const mars = new CelestialBody("mars", 6.4171e23, 3.3895e6, "planet");

      const earthConfig = materialManager.getMaterialConfigFor("earth", earth);
      const marsConfig = materialManager.getMaterialConfigFor("mars", mars);

      expect(earthConfig.color).toBe(0x4f94cd); // Blue
      expect(marsConfig.color).toBe(0xcd5c5c); // Red
      expect(earthConfig.color).not.toBe(marsConfig.color);
    });

    it("should provide texture URLs for major planets", () => {
      const earth = new CelestialBody("earth", 5.972e24, 6.371e6, "planet");

      const config = materialManager.getMaterialConfigFor("earth", earth);

      expect(config.textureUrl).toBeDefined();
      expect(config.textureUrl).toContain("data:image/png;base64");
    });
  });

  describe("Resource Management", () => {
    it("should dispose of configurations when requested", () => {
      const celestialBody = new CelestialBody("mercury", 3.3011e23, 2.4397e6, "planet");

      materialManager.getMaterialConfigFor("mercury", celestialBody);
      expect(materialManager.getCacheSize()).toBe(1);

      materialManager.dispose();

      expect(materialManager.getCacheSize()).toBe(0);
    });

    it("should not crash on multiple dispose calls", () => {
      expect(() => {
        materialManager.dispose();
        materialManager.dispose();
        materialManager.dispose();
      }).not.toThrow();
    });

    it("should throw error when used after disposal", () => {
      const celestialBody = new CelestialBody("neptune", 1.02413e26, 2.4622e7, "planet");

      materialManager.dispose();

      expect(() => {
        materialManager.getMaterialConfigFor("neptune", celestialBody);
      }).toThrow("MaterialManager has been disposed");
    });
  });

  describe("Configuration Types", () => {
    it("should create stellar configurations with emissive properties", () => {
      const star = new CelestialBody("custom-star", 1e30, 1e9, "star");

      const config = materialManager.getMaterialConfigFor("custom-star", star);

      expect(config.emissive).toBeDefined();
      expect(config.emissiveIntensity).toBeDefined();
      expect(config.textureType).toBe("emissive");
    });

    it("should create planetary configurations with diffuse properties", () => {
      const planet = new CelestialBody("custom-planet", 1e24, 1e6, "planet");

      const config = materialManager.getMaterialConfigFor("custom-planet", planet);

      expect(config.textureType).toBe("diffuse");
      expect(config.emissive).toBeUndefined();
    });
  });
});
