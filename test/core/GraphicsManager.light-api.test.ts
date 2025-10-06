import { GraphicsManager } from "@core/GraphicsManager";
import { DirectionalLightConfig, PointLightConfig } from "@interfaces/LightConfig";

jest.mock("three", () => {
  const originalThree = jest.requireActual("three");

  // Mock light classes
  const mockLight = {
    position: { set: jest.fn() },
    target: { position: { set: jest.fn() } },
    castShadow: false,
    shadow: {
      mapSize: { width: 0, height: 0 },
      camera: {
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        near: 0,
        far: 0,
      },
    },
    userData: {},
  };

  return {
    ...originalThree,
    WebGLRenderer: jest.fn(() => ({
      setSize: jest.fn(),
      domElement: document.createElement("div"),
      render: jest.fn(),
      setClearColor: jest.fn(),
    })),
    DirectionalLight: jest.fn(() => ({ ...mockLight })),
    PointLight: jest.fn(() => ({ ...mockLight })),
    AmbientLight: jest.fn(() => ({ ...mockLight })),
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

describe("GraphicsManager Light API - Specific Light Types", () => {
  let graphicsManager: GraphicsManager;

  beforeEach(() => {
    graphicsManager = new GraphicsManager();
  });

  it("should handle directional light configuration", () => {
    const config: DirectionalLightConfig = {
      type: "directional",
      color: 0xffffff,
      intensity: 1.0,
      position: { x: 10, y: 10, z: 10 },
      target: { x: 0, y: 0, z: 0 },
      castShadow: true,
      shadow: {
        mapSize: { width: 1024, height: 1024 },
        camera: {
          left: -10,
          right: 10,
          top: 10,
          bottom: -10,
          near: 0.1,
          far: 100,
        },
      },
    };

    expect(() => graphicsManager.addLight("dir-light", config)).not.toThrow();
    expect(() => graphicsManager.updateLight("dir-light", config)).not.toThrow();
    expect(() => graphicsManager.removeLight("dir-light")).not.toThrow();
  });

  it("should handle point light configuration", () => {
    const config: PointLightConfig = {
      type: "point",
      color: 0xff0000,
      intensity: 0.8,
      position: { x: 5, y: 5, z: 5 },
      distance: 100,
      decay: 2,
      castShadow: true,
      shadow: {
        mapSize: { width: 512, height: 512 },
        camera: { near: 0.1, far: 50 },
      },
    };

    expect(() => graphicsManager.addLight("point-light", config)).not.toThrow();
    expect(() => graphicsManager.updateLight("point-light", config)).not.toThrow();
    expect(() => graphicsManager.removeLight("point-light")).not.toThrow();
  });

  it("should handle light replacement when adding with same id", () => {
    const config1: DirectionalLightConfig = {
      type: "directional",
      color: 0xffffff,
      intensity: 1.0,
      position: { x: 10, y: 10, z: 10 },
      target: { x: 0, y: 0, z: 0 },
    };

    const config2: PointLightConfig = {
      type: "point",
      color: 0xff0000,
      intensity: 0.5,
      position: { x: 0, y: 10, z: 0 },
    };

    // Add directional light
    graphicsManager.addLight("test-light", config1);

    // Replace with point light (same id)
    expect(() => graphicsManager.addLight("test-light", config2)).not.toThrow();
  });
});
