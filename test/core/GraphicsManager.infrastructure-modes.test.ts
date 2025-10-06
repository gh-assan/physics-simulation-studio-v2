import { GraphicsManager } from "@core/GraphicsManager";
import * as THREE from "three";

jest.mock("three", () => {
  const originalThree = jest.requireActual("three");
  return {
    ...originalThree,
    WebGLRenderer: jest.fn(() => ({
      setSize: jest.fn(),
      domElement: document.createElement("div"),
      render: jest.fn(),
      setClearColor: jest.fn(),
    })),
  };
});

jest.mock("three/examples/jsm/controls/OrbitControls", () => ({
  OrbitControls: jest.fn(() => ({
    enableDamping: true,
    dampingFactor: 0.05,
    update: jest.fn(),
    dispose: jest.fn(),
  })),
}));

describe("GraphicsManager infrastructure modes", () => {
  let gm: GraphicsManager;

  beforeEach(() => {
    gm = new GraphicsManager();
  });

  describe("infrastructure mode behavior", () => {
    it("should use studio-default mode by default", () => {
      expect(gm.getInfrastructureMode()).toBe("studio-default");
    });

    it("should include all lights and grid in studio-default mode", () => {
      // Set mode to studio-default (should be default)
      gm.setInfrastructureMode("studio-default");

      // Create a fresh GraphicsManager to test initial setup
      const freshGm = new GraphicsManager();
      freshGm.setInfrastructureMode("studio-default");

      // Trigger infrastructure setup
      freshGm.ensureInfrastructure();

      // Get scene children and count infrastructure objects
      const scene = freshGm.getScene();
      const children = scene.children;

      const ambientLights = children.filter((child) => child.type === "AmbientLight");
      const hemisphereLights = children.filter((child) => child.type === "HemisphereLight");
      const directionalLights = children.filter((child) => child.type === "DirectionalLight");
      const gridHelpers = children.filter((child) => child.type === "GridHelper");

      // Should have all infrastructure in studio-default mode
      expect(ambientLights.length).toBe(1);
      expect(hemisphereLights.length).toBe(1);
      expect(directionalLights.length).toBe(1);
      expect(gridHelpers.length).toBe(1);
    });

    it("should only include grid in minimal mode", () => {
      // Set mode to minimal before initial setup
      const freshGm = new GraphicsManager();
      freshGm.setInfrastructureMode("minimal");

      // Trigger infrastructure setup
      const result = freshGm.ensureInfrastructure();

      const scene = freshGm.getScene();
      const children = scene.children;

      const ambientLights = children.filter((child) => child.type === "AmbientLight");
      const hemisphereLights = children.filter((child) => child.type === "HemisphereLight");
      const directionalLights = children.filter((child) => child.type === "DirectionalLight");
      const gridHelpers = children.filter((child) => child.type === "GridHelper");

      // Should only have grid in minimal mode
      expect(ambientLights.length).toBe(0);
      expect(hemisphereLights.length).toBe(0);
      expect(directionalLights.length).toBe(0);
      expect(gridHelpers.length).toBe(1);
      expect(result.total).toBe(1);
    });

    it("should include no infrastructure in none mode", () => {
      // Set mode to none before initial setup
      const freshGm = new GraphicsManager();
      freshGm.setInfrastructureMode("none");

      // Trigger infrastructure setup
      const result = freshGm.ensureInfrastructure();

      const scene = freshGm.getScene();
      const children = scene.children;

      const ambientLights = children.filter((child) => child.type === "AmbientLight");
      const hemisphereLights = children.filter((child) => child.type === "HemisphereLight");
      const directionalLights = children.filter((child) => child.type === "DirectionalLight");
      const gridHelpers = children.filter((child) => child.type === "GridHelper");

      // Should have no infrastructure in none mode
      expect(ambientLights.length).toBe(0);
      expect(hemisphereLights.length).toBe(0);
      expect(directionalLights.length).toBe(0);
      expect(gridHelpers.length).toBe(0);
      expect(result.total).toBe(0);
    });

    it("should be idempotent when calling ensureInfrastructure multiple times", () => {
      gm.setInfrastructureMode("studio-default");

      // Call ensureInfrastructure multiple times
      const result1 = gm.ensureInfrastructure();
      const result2 = gm.ensureInfrastructure();
      const result3 = gm.ensureInfrastructure();

      // Should return consistent results
      expect(result2.added).toBe(0); // Nothing new added on second call
      expect(result3.added).toBe(0); // Nothing new added on third call
      expect(result1.total).toBe(result2.total);
      expect(result2.total).toBe(result3.total);
    });

    it("should handle mode changes correctly", () => {
      // Start with studio-default
      gm.setInfrastructureMode("studio-default");
      let result = gm.ensureInfrastructure();
      expect(result.total).toBe(4); // All lights + grid

      // Switch to minimal - should not remove existing infrastructure
      // (mode only affects new infrastructure creation)
      gm.setInfrastructureMode("minimal");
      result = gm.ensureInfrastructure();
      expect(result.total).toBe(4); // Existing infrastructure remains

      // Create fresh instance with minimal mode
      const minimalGm = new GraphicsManager();
      minimalGm.setInfrastructureMode("minimal");
      result = minimalGm.ensureInfrastructure();
      expect(result.total).toBe(1); // Only grid
    });

    it("should maintain backward compatibility with existing calls", () => {
      // Default behavior should remain unchanged
      const defaultGm = new GraphicsManager();
      const result = defaultGm.ensureInfrastructure();

      // Should still create all infrastructure by default
      expect(result.total).toBe(4);
      expect(defaultGm.getInfrastructureMode()).toBe("studio-default");
    });

    it("should handle infrastructure mode changes on fresh scene", () => {
      // Test each mode on fresh scenes
      const modes = ["studio-default", "minimal", "none"] as const;
      const expectedCounts = [4, 1, 0]; // Expected total infrastructure counts

      for (let i = 0; i < modes.length; i++) {
        const testGm = new GraphicsManager();
        testGm.setInfrastructureMode(modes[i]);
        const result = testGm.ensureInfrastructure();

        expect(result.total).toBe(expectedCounts[i]);
        expect(testGm.getInfrastructureMode()).toBe(modes[i]);
      }
    });

    it("should respect infrastructure mode in constructor setup", () => {
      // The constructor currently always sets up full infrastructure
      // This test verifies that the mode will be respected when we update the constructor

      // For now, test that the mode can be set and retrieved correctly
      const testGm = new GraphicsManager();
      testGm.setInfrastructureMode("none");
      expect(testGm.getInfrastructureMode()).toBe("none");

      // After we implement constructor awareness, this should create no infrastructure
      // Currently it will still create infrastructure because constructor runs setupLighting
    });
  });

  describe("infrastructure object counting", () => {
    it("should return accurate counts for studio-default mode", () => {
      gm.setInfrastructureMode("studio-default");
      const result = gm.ensureInfrastructure();

      expect(result.total).toBe(4); // 3 lights + 1 grid
      expect(result.added).toBeGreaterThanOrEqual(0);
    });

    it("should return accurate counts for minimal mode", () => {
      const freshGm = new GraphicsManager();
      freshGm.setInfrastructureMode("minimal");
      const result = freshGm.ensureInfrastructure();

      expect(result.total).toBe(1); // 1 grid only
    });

    it("should return accurate counts for none mode", () => {
      const freshGm = new GraphicsManager();
      freshGm.setInfrastructureMode("none");
      const result = freshGm.ensureInfrastructure();

      expect(result.total).toBe(0); // No infrastructure
      expect(result.added).toBe(0);
    });
  });
});
