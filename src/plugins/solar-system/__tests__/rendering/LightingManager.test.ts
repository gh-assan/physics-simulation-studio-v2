/**
 * LightingManager Test Suite
 * Tests for Phase 3B dynamic solar illumination system
 */

import * as THREE from "three";
import { CelestialBody } from "../../components/CelestialBody";
import { LightingManager } from "../../rendering/LightingManager";

describe("LightingManager", () => {
  let lightingManager: LightingManager;

  beforeEach(() => {
    lightingManager = new LightingManager();
  });

  afterEach(() => {
    lightingManager.dispose();
  });

  describe("Light Configuration", () => {
    it("should create stellar light configuration for stars", () => {
      const celestialBody = new CelestialBody("sun", 1.989e30, 6.96e8, "star");

      const config = lightingManager.getLightConfigFor("sun", celestialBody);

      expect(config).toBeDefined();
      expect(config!.type).toBe("directional");
      expect(config!.color).toBe(0xffffff); // White light
      expect(config!.intensity).toBeGreaterThan(0);
      if (config && config.type === "directional") {
        expect(config.castShadow).toBe(true);
      }
    });

    it("should create ambient light configuration for general scene lighting", () => {
      const config = lightingManager.getAmbientLightConfig();

      expect(config).toBeDefined();
      expect(config.type).toBe("ambient");
      expect(config.color).toBe(0x404040); // Dim ambient
      expect(config.intensity).toBeLessThan(0.5);
    });

    it("should not create light configurations for non-stellar bodies", () => {
      const celestialBody = new CelestialBody("earth", 5.972e24, 6.371e6, "planet");

      const config = lightingManager.getLightConfigFor("earth", celestialBody);

      expect(config).toBeNull();
    });

    it("should cache light configurations to avoid recreation", () => {
      const celestialBody = new CelestialBody("sun", 1.989e30, 6.96e8, "star");

      const config1 = lightingManager.getLightConfigFor("sun", celestialBody);
      const config2 = lightingManager.getLightConfigFor("sun", celestialBody);

      expect(config1).toBe(config2); // Same reference (cached)
    });
  });

  // Helper to create a complete IGraphicsManager mock
  const createMockGraphicsManager = (overrides: any = {}) => ({
    // Scene and rendering
    getScene: jest.fn(() => new THREE.Scene()),
    getCamera: jest.fn(),
    getRenderer: jest.fn(),
    getCameraControls: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),

    // Rendering callbacks
    addRenderCallback: jest.fn(),
    removeRenderCallback: jest.fn(),

    // Mesh management
    addMesh: jest.fn(),
    removeMesh: jest.fn(),
    updateMesh: jest.fn(),
    getMesh: jest.fn(),

    // Physics objects
    removeTestObjects: jest.fn(),
    createPhysicsObject: jest.fn(),
    removePhysicsObject: jest.fn(),
    updateObjectTransform: jest.fn(),

    // Visual effects
    updateCollisionFlashes: jest.fn(),
    ensureInfrastructure: jest.fn(),
    setBackgroundColor: jest.fn(),
    attachVisualEffects: jest.fn(),

    // Light management (Phase 31.A)
    addLight: jest.fn(),
    updateLight: jest.fn(),
    removeLight: jest.fn(),

    // Appearance policy (Phase 31.A)
    setAppearancePolicy: jest.fn(),
    getAppearancePolicy: jest.fn(),
    setInfrastructureMode: jest.fn(),
    getInfrastructureMode: jest.fn(),

    // Mesh observer (Phase 31.A)
    registerMeshObserver: jest.fn(),

    // Highlighting (inherited)
    highlightSelection: jest.fn(),
    flashCollision: jest.fn(),

    // Override with specific properties if needed
    ...overrides,
  });

  describe("Light Enhancement", () => {
    it("should enhance scene with directional lighting based on stellar positions", () => {
      const celestialBody = new CelestialBody("sun", 1.989e30, 6.96e8, "star");
      const position = { x: 100, y: 0, z: 0 };

      const mockGraphicsManager = createMockGraphicsManager();
      lightingManager.enhanceSceneLighting("sun", celestialBody, position, mockGraphicsManager);

      expect(mockGraphicsManager.addLight).toHaveBeenCalledWith(
        "sun-light",
        expect.objectContaining({
          type: "directional",
          position: position,
          target: { x: 0, y: 0, z: 0 }, // Points to origin
          color: 0xffffff,
          intensity: expect.any(Number),
          castShadow: true,
        })
      );
    });

    it("should update existing light positions when called multiple times", () => {
      const celestialBody = new CelestialBody("sun", 1.989e30, 6.96e8, "star");
      const position1 = { x: 100, y: 0, z: 0 };
      const position2 = { x: -50, y: 100, z: 0 };

      const mockGraphicsManager = createMockGraphicsManager();

      // First call
      lightingManager.enhanceSceneLighting("sun", celestialBody, position1, mockGraphicsManager);
      expect(mockGraphicsManager.addLight).toHaveBeenCalledTimes(1);

      // Second call with different position
      lightingManager.enhanceSceneLighting("sun", celestialBody, position2, mockGraphicsManager);
      expect(mockGraphicsManager.updateLight).toHaveBeenCalledWith(
        "sun-light",
        expect.objectContaining({
          position: position2,
        })
      );
    });
  });

  describe("Shadow Configuration", () => {
    it("should configure shadow properties for stellar lights", () => {
      const celestialBody = new CelestialBody("sun", 1.989e30, 6.96e8, "star");

      const config = lightingManager.getLightConfigFor("sun", celestialBody);

      if (config && config.type === "directional") {
        expect(config.castShadow).toBe(true);
        expect(config.shadow).toBeDefined();
        expect(config.shadow?.mapSize).toBeDefined();
        expect(config.shadow?.camera).toBeDefined();
      }
    });

    it("should provide appropriate shadow camera settings", () => {
      const celestialBody = new CelestialBody("sun", 1.989e30, 6.96e8, "star");

      const config = lightingManager.getLightConfigFor("sun", celestialBody);

      if (config && config.type === "directional" && config.shadow) {
        expect(config.shadow.camera.left).toBeLessThan(0);
        expect(config.shadow.camera.right).toBeGreaterThan(0);
        expect(config.shadow.camera.top).toBeGreaterThan(0);
        expect(config.shadow.camera.bottom).toBeLessThan(0);
        expect(config.shadow.camera.near).toBeGreaterThan(0);
        expect(config.shadow.camera.far).toBeGreaterThan(config.shadow.camera.near);
      }
    });
  });

  describe("Resource Management", () => {
    it("should dispose of all cached configurations when requested", () => {
      const celestialBody = new CelestialBody("sun", 1.989e30, 6.96e8, "star");

      // Create configuration to cache it
      lightingManager.getLightConfigFor("sun", celestialBody);
      expect(lightingManager.__test_getCacheSize()).toBe(1);

      lightingManager.dispose();

      expect(lightingManager.__test_getCacheSize()).toBe(0);
    });

    it("should return null after disposal", () => {
      const celestialBody = new CelestialBody("sun", 1.989e30, 6.96e8, "star");

      lightingManager.dispose();

      const config = lightingManager.getLightConfigFor("sun", celestialBody);
      expect(config).toBeNull();
    });
  });

  describe("Multiple Light Sources", () => {
    it("should handle multiple stellar bodies with different light configurations", () => {
      const sun = new CelestialBody("sun", 1.989e30, 6.96e8, "star");
      const proxima = new CelestialBody("proxima-centauri", 2.446e29, 1.002e8, "star");

      const sunConfig = lightingManager.getLightConfigFor("sun", sun);
      const proximaConfig = lightingManager.getLightConfigFor("proxima-centauri", proxima);

      expect(sunConfig).toBeDefined();
      expect(proximaConfig).toBeDefined();
      expect(sunConfig).not.toBe(proximaConfig); // Different configurations
    });
  });
});
