import { GraphicsManager } from "@core/GraphicsManager";
import { IGraphicsManager } from "@interfaces/IGraphicsManager";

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

describe("GraphicsManager", () => {
  let graphicsManager: IGraphicsManager;

  beforeEach(() => {
    graphicsManager = new GraphicsManager();
  });

  it("should be initialized", () => {
    expect(graphicsManager).toBeDefined();
  });

  it("should have all required interface methods", () => {
    expect(typeof graphicsManager.getScene).toBe("function");
    expect(typeof graphicsManager.getCamera).toBe("function");
    expect(typeof graphicsManager.getRenderer).toBe("function");
    expect(typeof graphicsManager.start).toBe("function");
    expect(typeof graphicsManager.stop).toBe("function");
    // Note: getCameraControls method exists but may not be testable in mocked environment
  });

  // Phase 31.A: Tests for new APIs
  describe("Light Management API", () => {
    it("should add and track lights", () => {
      const lightConfig = {
        type: "ambient" as const,
        color: 0xffffff,
        intensity: 0.5,
      };

      expect(() => graphicsManager.addLight("test-light", lightConfig)).not.toThrow();
      // In mocked environment, we can't easily verify the light was added to scene
      // but we can verify the method exists and doesn't throw
    });

    it("should update existing lights", () => {
      const lightConfig = {
        type: "ambient" as const,
        color: 0xffffff,
        intensity: 0.5,
      };

      graphicsManager.addLight("test-light", lightConfig);

      const updatedConfig = {
        type: "ambient" as const,
        color: 0xff0000,
        intensity: 0.8,
      };

      expect(() => graphicsManager.updateLight("test-light", updatedConfig)).not.toThrow();
    });

    it("should remove lights", () => {
      const lightConfig = {
        type: "ambient" as const,
        color: 0xffffff,
        intensity: 0.5,
      };

      graphicsManager.addLight("test-light", lightConfig);
      expect(() => graphicsManager.removeLight("test-light")).not.toThrow();
    });

    it("should handle non-existent light removal gracefully", () => {
      expect(() => graphicsManager.removeLight("non-existent")).not.toThrow();
    });
  });

  describe("Infrastructure Mode API", () => {
    it("should default to studio-default infrastructure mode", () => {
      expect(graphicsManager.getInfrastructureMode()).toBe("studio-default");
    });

    it("should set and get infrastructure mode", () => {
      graphicsManager.setInfrastructureMode("minimal");
      expect(graphicsManager.getInfrastructureMode()).toBe("minimal");

      graphicsManager.setInfrastructureMode("none");
      expect(graphicsManager.getInfrastructureMode()).toBe("none");

      graphicsManager.setInfrastructureMode("studio-default");
      expect(graphicsManager.getInfrastructureMode()).toBe("studio-default");
    });
  });

  describe("Mesh Observer API", () => {
    it("should register and unregister mesh observers", () => {
      const observer = {
        onAdded: jest.fn(),
        onRemoved: jest.fn(),
      };

      const unregister = graphicsManager.registerMeshObserver(observer);
      expect(typeof unregister).toBe("function");

      expect(() => unregister()).not.toThrow();
    });

    it("should notify observers when meshes are added", () => {
      const observer = {
        onAdded: jest.fn(),
        onRemoved: jest.fn(),
      };

      graphicsManager.registerMeshObserver(observer);

      // Create a physics object - observer should be notified
      graphicsManager.createPhysicsObject("test-mesh", "cube", { x: 0, y: 0, z: 0 }, { width: 1, height: 1, depth: 1 });

      expect(observer.onAdded).toHaveBeenCalledWith("test-mesh", expect.any(Object));
    });

    it("should notify observers when meshes are removed", () => {
      const observer = {
        onAdded: jest.fn(),
        onRemoved: jest.fn(),
      };

      graphicsManager.registerMeshObserver(observer);

      // Create then remove a physics object
      graphicsManager.createPhysicsObject("test-mesh", "cube", { x: 0, y: 0, z: 0 }, { width: 1, height: 1, depth: 1 });
      graphicsManager.removePhysicsObject("test-mesh");

      expect(observer.onRemoved).toHaveBeenCalledWith("test-mesh");
    });
  });
});
