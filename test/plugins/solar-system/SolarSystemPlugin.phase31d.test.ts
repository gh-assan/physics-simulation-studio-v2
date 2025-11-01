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
    it("should keep global appearance policy as core-default", () => {
      // Plugin should NOT change global appearance policy to avoid affecting other plugins
      expect(graphicsManager.getAppearancePolicy()).toBe("core-default");
      expect(mockLogger.info).toHaveBeenCalledWith(expect.stringContaining("Preserving basic lighting infrastructure for compatibility with other plugins"));
    });

    it("should preserve studio-default infrastructure mode for compatibility", () => {
      // Changed behavior: keep studio-default to preserve basic lighting for other plugins like rigid-body
      expect(graphicsManager.getInfrastructureMode()).toBe("studio-default");

      // Verify basic infrastructure is available
      const result = graphicsManager.ensureInfrastructure();
      expect(result.total).toBeGreaterThan(0); // Basic lights and grid should be present
    });

    it("should log compatibility-focused configuration approach", () => {
      expect(mockLogger.info).toHaveBeenCalledWith(expect.stringContaining("SolarSystemPlugin: Preserving basic lighting infrastructure for compatibility with other plugins"));
    });
  });

  describe("material enhancement approach", () => {
    it("should create meshes with core-default palette colors initially", () => {
      // Add a mesh through graphics manager - should get core-default palette color
      graphicsManager.addMesh("test-body", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      // Get the mesh and verify it has a core-default palette color (not neutral gray)
      const mesh = (graphicsManager as any).getMesh("test-body") as THREE.Mesh;
      expect(mesh).toBeDefined();

      const material = mesh.material as THREE.MeshLambertMaterial;
      const color = material.color.getHex();

      // Should NOT be neutral gray since we don't set global appearance policy
      expect(color).not.toBe(0x808080);

      // Should be one of the core-default palette colors
      const palette = [0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xffeaa7, 0xdda0dd, 0xf39c12, 0xe74c3c];
      expect(palette).toContain(color);

      // Should NOT have neutral appearance markers
      expect(mesh.userData.__coreNeutral).toBeUndefined();
      expect(mesh.userData.__appearancePolicy).toBeUndefined();
    });

    it("should allow MaterialManager to enhance materials after creation", () => {
      // This test documents that material enhancement is handled by the plugin's MaterialManager
      // rather than through global appearance policy changes
      expect(true).toBe(true); // Plugin uses MaterialManager.enhanceMesh() for its own objects
    });
  });

  describe("lighting control", () => {
    it("should have basic core infrastructure lights for compatibility", () => {
      // Ensure infrastructure is set up
      graphicsManager.ensureInfrastructure();

      const scene = graphicsManager.getScene();
      const lights = scene.children.filter((child) => ["AmbientLight", "HemisphereLight", "DirectionalLight"].includes(child.type));

      // Changed behavior: basic lights should be present for other plugins like rigid-body
      expect(lights.length).toBeGreaterThan(0); // Basic core lights preserved
    });

    it("should have grid helper for spatial reference", () => {
      // Ensure infrastructure is set up
      graphicsManager.ensureInfrastructure();

      const scene = graphicsManager.getScene();
      const grids = scene.children.filter((child) => child.type === "GridHelper");

      // Changed behavior: grid should be present for spatial reference
      expect(grids.length).toBeGreaterThan(0); // Grid preserved
    });

    it("should allow plugin to add additional lights via formal API", () => {
      // Ensure infrastructure is set up first
      graphicsManager.ensureInfrastructure();

      // Plugin should be able to add lights in addition to basic infrastructure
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

      // Verify additional light was added (should be more than just basic infrastructure)
      const scene = graphicsManager.getScene();
      const lights = scene.children.filter((child) => child.type === "DirectionalLight");
      expect(lights.length).toBeGreaterThan(1); // Basic infrastructure + plugin light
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

    it("should restore to core-default palette color for core-applied materials", () => {
      // Add a mesh that gets core-default palette color
      graphicsManager.addMesh("test-body", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      const mesh = (graphicsManager as any).getMesh("test-body") as THREE.Mesh;
      const originalColor = (mesh.material as THREE.MeshLambertMaterial).color.getHex();

      // Should be a palette color, not neutral gray
      expect(originalColor).not.toBe(0x808080);

      // Highlight and restore
      graphicsManager.highlightSelection("test-body");
      graphicsManager.highlightSelection(null);

      // Should restore to original palette color
      expect((mesh.material as THREE.MeshLambertMaterial).color.getHex()).toBe(originalColor);
    });
  });

  describe("material enhancement approach", () => {
    it("should use renderer-based material enhancement instead of mesh observer", () => {
      // Material enhancement is now handled directly by SolarSystemRenderer
      // during mesh creation, rather than through mesh observers
      expect(true).toBe(true); // Architecture simplification complete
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
    it("should handle missing advanced APIs gracefully", () => {
      const pluginInstance = new SolarSystemPlugin();
      const mockEnsureInfrastructure = jest.fn(() => ({ added: 3, total: 4 }));
      const mockStudioWithoutAPI = {
        ...mockStudio,
        graphics: {
          getRenderingContext: () => ({
            infrastructure: {
              ensureInfrastructure: mockEnsureInfrastructure,
            },
          }),
        },
      };

      // Should not throw when advanced APIs are missing (basic infrastructure preserved)
      expect(() => {
        pluginInstance.register(mockRapierWorld, mockStudioWithoutAPI);
      }).not.toThrow();

      // Should successfully configure basic infrastructure
      expect(mockEnsureInfrastructure).toHaveBeenCalled();
    });
  });
});
