import { GraphicsManager } from "@core/GraphicsManager";
import { World } from "@core/World";
import { SolarSystemPlugin } from "@plugins/solar-system";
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

describe("SolarSystemPlugin Phase 31.D Integration", () => {
  let plugin: SolarSystemPlugin;
  let graphicsManager: GraphicsManager;
  let world: World;
  let mockLogger: { info: jest.Mock; warn: jest.Mock };
  let mockRapierWorld: any;
  let mockStudio: any;

  beforeEach(() => {
    graphicsManager = new GraphicsManager();
    world = new World();
    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
    };

    // Mock Rapier world
    mockRapierWorld = {
      bodies: { values: () => [] },
      step: jest.fn(),
    };

    // Mock studio context
    mockStudio = {
      world,
      eventBus: { subscribe: jest.fn(), publish: jest.fn() },
      logger: mockLogger,
      renderingHost: graphicsManager,
      controlPanelProviders: [],
      graphics: graphicsManager, // Add graphics property for plugin to find
    };

    plugin = new SolarSystemPlugin();

    // Register plugin with core services
    plugin.register(mockRapierWorld, mockStudio);
  });

  describe("plugin policy configuration", () => {
    it("should configure neutral appearance policy", () => {
      expect(graphicsManager.getAppearancePolicy()).toBe("neutral");
      expect(mockLogger.info).toHaveBeenCalledWith(expect.stringContaining("Configured neutral appearance and no-infrastructure mode"));
    });

    it("should configure none infrastructure mode", () => {
      expect(graphicsManager.getInfrastructureMode()).toBe("none");

      // Verify no infrastructure was added
      const result = graphicsManager.ensureInfrastructure();
      expect(result.total).toBe(0); // No lights or grid
    });

    it("should register mesh observer", () => {
      expect(mockLogger.info).toHaveBeenCalledWith(expect.stringContaining("Registered mesh observer for immediate material enhancement"));
    });
  });

  describe("neutral appearance behavior", () => {
    it("should create meshes with neutral gray materials", () => {
      // Add a mesh through graphics manager
      graphicsManager.addMesh("test-body", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      // Get the mesh and verify neutral appearance
      const mesh = (graphicsManager as any).getMesh("test-body") as THREE.Mesh;
      expect(mesh).toBeDefined();

      const material = mesh.material as THREE.MeshLambertMaterial;
      expect(material.color.getHex()).toBe(0x808080); // Neutral gray

      // Should have neutral appearance markers
      expect(mesh.userData.__coreNeutral).toBe(true);
      expect(mesh.userData.__appearancePolicy).toBe("neutral");
    });

    it("should not show palette colors", () => {
      // Create multiple meshes
      const meshIds = ["body-1", "body-2", "body-3"];

      for (const id of meshIds) {
        graphicsManager.addMesh(id, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");
      }

      // All should have neutral gray, not palette colors
      for (const id of meshIds) {
        const mesh = (graphicsManager as any).getMesh(id) as THREE.Mesh;
        const material = mesh.material as THREE.MeshLambertMaterial;
        expect(material.color.getHex()).toBe(0x808080);
      }
    });
  });

  describe("lighting control", () => {
    it("should have no core infrastructure lights", () => {
      const scene = graphicsManager.getScene();
      const lights = scene.children.filter((child) => ["AmbientLight", "HemisphereLight", "DirectionalLight"].includes(child.type));

      expect(lights.length).toBe(0); // No core lights
    });

    it("should have no grid helper", () => {
      const scene = graphicsManager.getScene();
      const grids = scene.children.filter((child) => child.type === "GridHelper");

      expect(grids.length).toBe(0); // No grid
    });

    it("should allow plugin to add lights via formal API", () => {
      // Plugin should be able to add lights
      const lightConfig = {
        type: "directional" as const,
        color: 0xffffff,
        intensity: 1.0,
        position: { x: 10, y: 10, z: 10 },
        target: { x: 0, y: 0, z: 0 },
        castShadow: true,
      };

      expect(() => {
        graphicsManager.addLight("sun-light", lightConfig);
      }).not.toThrow();

      // Verify light was added
      const scene = graphicsManager.getScene();
      const lights = scene.children.filter((child) => child.type === "DirectionalLight");
      expect(lights.length).toBe(1);
    });
  });

  describe("highlight compatibility", () => {
    it("should preserve plugin materials during highlight cycle", () => {
      // Add a mesh with neutral appearance
      graphicsManager.addMesh("test-body", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      const mesh = (graphicsManager as any).getMesh("test-body") as THREE.Mesh;

      // Plugin overrides material (simulating MaterialManager enhancement)
      const pluginMaterial = new THREE.MeshLambertMaterial({ color: 0xff6600 }); // Orange like Mars
      mesh.material = pluginMaterial;

      // Highlight and restore
      graphicsManager.highlightSelection("test-body");
      expect((mesh.material as THREE.MeshLambertMaterial).color.getHex()).toBe(0xffff00); // Highlighted

      graphicsManager.highlightSelection(null);
      expect((mesh.material as THREE.MeshLambertMaterial).color.getHex()).toBe(0xff6600); // Restored to plugin material
    });

    it("should restore to neutral gray for core-applied materials", () => {
      // Add a mesh that keeps core neutral material
      graphicsManager.addMesh("test-body", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      const mesh = (graphicsManager as any).getMesh("test-body") as THREE.Mesh;
      expect((mesh.material as THREE.MeshLambertMaterial).color.getHex()).toBe(0x808080); // Neutral

      // Highlight and restore
      graphicsManager.highlightSelection("test-body");
      graphicsManager.highlightSelection(null);

      // Should restore to neutral gray
      expect((mesh.material as THREE.MeshLambertMaterial).color.getHex()).toBe(0x808080);
    });
  });

  describe("mesh observer functionality", () => {
    it("should trigger mesh observer when meshes are added", () => {
      // Clear previous log calls
      mockLogger.info.mockClear();

      // Add a mesh - should trigger observer
      graphicsManager.addMesh("observed-body", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      // Should have logged mesh observer activity
      expect(mockLogger.info).toHaveBeenCalledWith(expect.stringContaining("Mesh observer - enhancing mesh observed-body immediately"));
    });
  });

  describe("plugin name and state", () => {
    it("should return correct plugin name", () => {
      expect(plugin.getName()).toBe("Solar System Plugin"); // Use actual name from implementation
    });

    it("should be properly initialized", () => {
      // Check if systems were set up (indicator of successful initialization)
      expect((plugin as any).systems).toBeDefined();
      expect((plugin as any).entityCreationService).toBeDefined();
    });
  });

  describe("API availability handling", () => {
    it("should handle missing registerMeshObserver gracefully", () => {
      const pluginInstance = new SolarSystemPlugin();
      const mockStudioWithoutAPI = {
        ...mockStudio,
        graphics: {
          // Graphics manager without Phase 31.A APIs
          getScene: jest.fn(),
          addMesh: jest.fn(),
          ensureInfrastructure: jest.fn(() => ({ added: 0, total: 0 })),
          // Missing: registerMeshObserver, setAppearancePolicy, setInfrastructureMode
        },
      };

      // Should not throw when APIs are missing
      expect(() => {
        pluginInstance.register(mockRapierWorld, mockStudioWithoutAPI);
      }).not.toThrow();

      // Should log warning about missing API
      expect(mockLogger.warn).toHaveBeenCalledWith(expect.stringContaining("registerMeshObserver not available"));
    });
  });
});
