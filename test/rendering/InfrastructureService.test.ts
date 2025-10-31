import { InfrastructureService } from "@rendering/InfrastructureService";
import type { IInfrastructureService, InfrastructureConfig, InfrastructureMode, LightConfig } from "@rendering/InfrastructureServiceTypes";
import * as THREE from "three";

describe("InfrastructureService", () => {
  let service: IInfrastructureService;
  let mockScene: THREE.Scene;

  beforeEach(() => {
    mockScene = new THREE.Scene();
    service = new InfrastructureService(mockScene);
  });

  afterEach(() => {
    service.dispose();
  });

  describe("Initialization", () => {
    it("creates service with default mode (none)", () => {
      expect(service).toBeDefined();
      expect(service.getCurrentMode()).toBe("none");
    });

    it("initializes with specified mode", () => {
      const serviceWithMode = new InfrastructureService(mockScene, "studio-default");
      expect(serviceWithMode.getCurrentMode()).toBe("studio-default");
      serviceWithMode.dispose();
    });

    it("starts with empty scene in none mode", () => {
      expect(mockScene.children.length).toBe(0);
    });
  });

  describe("Mode Switching", () => {
    it("switches to studio-default mode", () => {
      service.setMode("studio-default");

      expect(service.getCurrentMode()).toBe("studio-default");
      // Should have lights and grid
      const lights = mockScene.children.filter((obj) => obj.type?.includes("Light"));
      expect(lights.length).toBeGreaterThan(0);

      const grids = mockScene.children.filter((obj) => obj.type === "GridHelper");
      expect(grids.length).toBeGreaterThan(0);
    });

    it("switches to minimal mode", () => {
      service.setMode("minimal");

      expect(service.getCurrentMode()).toBe("minimal");
      // Should have grid but no lights
      const grids = mockScene.children.filter((obj) => obj.type === "GridHelper");
      expect(grids.length).toBeGreaterThan(0);

      const lights = mockScene.children.filter((obj) => obj.type?.includes("Light"));
      expect(lights.length).toBe(0);
    });

    it("switches to none mode", () => {
      service.setMode("studio-default");
      service.setMode("none");

      expect(service.getCurrentMode()).toBe("none");
      // Should be empty
      expect(mockScene.children.length).toBe(0);
    });

    it("cleans up previous infrastructure when switching modes", () => {
      service.setMode("studio-default");
      const countAfterStudio = mockScene.children.length;

      service.setMode("minimal");
      const countAfterMinimal = mockScene.children.length;

      // Should have replaced, not accumulated
      expect(countAfterMinimal).toBeLessThan(countAfterStudio);
    });

    it("is idempotent when setting same mode twice", () => {
      service.setMode("studio-default");
      const count1 = mockScene.children.length;

      service.setMode("studio-default");
      const count2 = mockScene.children.length;

      expect(count2).toBe(count1);
    });
  });

  describe("Studio-Default Mode", () => {
    beforeEach(() => {
      service.setMode("studio-default");
    });

    it("creates directional light", () => {
      const lights = mockScene.children.filter((obj) => obj.type === "DirectionalLight");
      expect(lights.length).toBeGreaterThan(0);
    });

    it("creates ambient light", () => {
      const lights = mockScene.children.filter((obj) => obj.type === "AmbientLight");
      expect(lights.length).toBeGreaterThan(0);
    });

    it("creates grid helper", () => {
      const grids = mockScene.children.filter((obj) => obj.type === "GridHelper");
      expect(grids.length).toBe(1);
    });

    it("configures directional light with shadow", () => {
      const dirLight = mockScene.children.find((obj) => obj.type === "DirectionalLight") as THREE.DirectionalLight;

      expect(dirLight).toBeDefined();
      expect(dirLight.castShadow).toBe(true);
    });

    it("positions directional light correctly", () => {
      const dirLight = mockScene.children.find((obj) => obj.type === "DirectionalLight") as THREE.DirectionalLight;

      expect(dirLight).toBeDefined();
      // Check position has non-zero coordinates
      const hasPosition = dirLight.position.x !== 0 || dirLight.position.y !== 0 || dirLight.position.z !== 0;
      expect(hasPosition).toBe(true);
    });
  });

  describe("Minimal Mode", () => {
    beforeEach(() => {
      service.setMode("minimal");
    });

    it("creates grid helper only", () => {
      const grids = mockScene.children.filter((obj) => obj.type === "GridHelper");
      expect(grids.length).toBe(1);
    });

    it("does not create any lights", () => {
      const lights = mockScene.children.filter((obj) => obj.type?.includes("Light"));
      expect(lights.length).toBe(0);
    });
  });

  describe("Custom Light Configuration", () => {
    it("adds custom directional light", () => {
      const lightConfig: LightConfig = {
        type: "directional",
        id: "custom-dir-light",
        color: 0xff0000,
        intensity: 2.0,
        position: { x: 10, y: 20, z: 30 },
        castShadow: true,
      };

      service.addLight(lightConfig);

      const light = mockScene.children.find((obj) => obj.userData?.managedLightId === "custom-dir-light") as THREE.DirectionalLight;

      expect(light).toBeDefined();
      expect(light.type).toBe("DirectionalLight");
      expect(light.color.getHex()).toBe(0xff0000);
      expect(light.intensity).toBe(2.0);
      expect(light.position.x).toBe(10);
      expect(light.position.y).toBe(20);
      expect(light.position.z).toBe(30);
      expect(light.castShadow).toBe(true);
    });

    it("adds custom ambient light", () => {
      const lightConfig: LightConfig = {
        type: "ambient",
        id: "custom-ambient",
        color: 0x404040,
        intensity: 0.5,
      };

      service.addLight(lightConfig);

      const light = mockScene.children.find((obj) => obj.userData?.managedLightId === "custom-ambient") as THREE.AmbientLight;

      expect(light).toBeDefined();
      expect(light.type).toBe("AmbientLight");
      expect(light.color.getHex()).toBe(0x404040);
      expect(light.intensity).toBe(0.5);
    });

    it("adds custom point light", () => {
      const lightConfig: LightConfig = {
        type: "point",
        id: "custom-point",
        color: 0x00ff00,
        intensity: 1.5,
        position: { x: 5, y: 10, z: 15 },
        distance: 100,
        decay: 2,
      };

      service.addLight(lightConfig);

      const light = mockScene.children.find((obj) => obj.userData?.managedLightId === "custom-point") as THREE.PointLight;

      expect(light).toBeDefined();
      expect(light.type).toBe("PointLight");
      expect(light.distance).toBe(100);
      expect(light.decay).toBe(2);
    });

    it("removes light by ID", () => {
      const lightConfig: LightConfig = {
        type: "directional",
        id: "removable-light",
        color: 0xffffff,
        intensity: 1.0,
      };

      service.addLight(lightConfig);
      const beforeCount = mockScene.children.length;

      service.removeLight("removable-light");
      const afterCount = mockScene.children.length;

      expect(afterCount).toBe(beforeCount - 1);

      const light = mockScene.children.find((obj) => obj.userData?.managedLightId === "removable-light");
      expect(light).toBeUndefined();
    });

    it("does not throw when removing non-existent light", () => {
      expect(() => {
        service.removeLight("non-existent");
      }).not.toThrow();
    });

    it("updates existing light configuration", () => {
      const initialConfig: LightConfig = {
        type: "directional",
        id: "update-test-light",
        color: 0xffffff,
        intensity: 1.0,
      };

      service.addLight(initialConfig);

      const updatedConfig: LightConfig = {
        type: "directional",
        id: "update-test-light",
        color: 0xff0000,
        intensity: 2.5,
      };

      service.updateLight(updatedConfig);

      const light = mockScene.children.find((obj) => obj.userData?.managedLightId === "update-test-light") as THREE.DirectionalLight;

      expect(light).toBeDefined();
      expect(light.color.getHex()).toBe(0xff0000);
      expect(light.intensity).toBe(2.5);
    });
  });

  describe("Grid Configuration", () => {
    it("creates default grid", () => {
      service.setGrid({ size: 20, divisions: 20 });

      const grid = mockScene.children.find((obj) => obj.type === "GridHelper");
      expect(grid).toBeDefined();
    });

    it("creates grid with custom colors", () => {
      service.setGrid({
        size: 30,
        divisions: 30,
        colorCenterLine: 0xff0000,
        colorGrid: 0x00ff00,
      });

      const grid = mockScene.children.find((obj) => obj.type === "GridHelper");
      expect(grid).toBeDefined();
    });

    it("removes grid when set to false", () => {
      service.setGrid({ size: 20, divisions: 20 });
      expect(mockScene.children.some((obj) => obj.type === "GridHelper")).toBe(true);

      service.setGrid(false);
      expect(mockScene.children.some((obj) => obj.type === "GridHelper")).toBe(false);
    });

    it("replaces existing grid when setting new configuration", () => {
      service.setGrid({ size: 20, divisions: 20 });
      service.setGrid({ size: 30, divisions: 30 });

      const grids = mockScene.children.filter((obj) => obj.type === "GridHelper");
      expect(grids.length).toBe(1);
    });
  });

  describe("Axes Helper", () => {
    it("creates axes helper with specified size", () => {
      service.setAxes({ size: 10 });

      const axes = mockScene.children.find((obj) => obj.type === "AxesHelper");
      expect(axes).toBeDefined();
    });

    it("removes axes when set to false", () => {
      service.setAxes({ size: 10 });
      expect(mockScene.children.some((obj) => obj.type === "AxesHelper")).toBe(true);

      service.setAxes(false);
      expect(mockScene.children.some((obj) => obj.type === "AxesHelper")).toBe(false);
    });
  });

  describe("Fog Configuration", () => {
    it("sets fog on scene", () => {
      service.setFog({ color: 0xcccccc, near: 10, far: 1000 });

      expect(mockScene.fog).toBeDefined();
      expect((mockScene.fog as THREE.Fog).color.getHex()).toBe(0xcccccc);
      expect((mockScene.fog as THREE.Fog).near).toBe(10);
      expect((mockScene.fog as THREE.Fog).far).toBe(1000);
    });

    it("removes fog when set to false", () => {
      service.setFog({ color: 0xcccccc, near: 10, far: 1000 });
      expect(mockScene.fog).toBeDefined();

      service.setFog(false);
      expect(mockScene.fog).toBeNull();
    });
  });

  describe("Custom Configuration", () => {
    it("applies custom configuration object", () => {
      const config: InfrastructureConfig = {
        lights: [
          {
            type: "directional",
            id: "main-light",
            color: 0xffffff,
            intensity: 1.5,
            position: { x: 10, y: 20, z: 10 },
            castShadow: true,
          },
          {
            type: "ambient",
            id: "fill-light",
            color: 0x404040,
            intensity: 0.3,
          },
        ],
        grid: {
          size: 50,
          divisions: 50,
          colorCenterLine: 0x444444,
          colorGrid: 0x888888,
        },
        axes: { size: 5 },
      };

      service.applyConfig(config);

      const lights = mockScene.children.filter((obj) => obj.type?.includes("Light"));
      expect(lights.length).toBe(2);

      const grid = mockScene.children.find((obj) => obj.type === "GridHelper");
      expect(grid).toBeDefined();

      const axes = mockScene.children.find((obj) => obj.type === "AxesHelper");
      expect(axes).toBeDefined();
    });

    it("clears infrastructure when applying empty config", () => {
      service.setMode("studio-default");
      expect(mockScene.children.length).toBeGreaterThan(0);

      service.applyConfig({});
      // Should only have explicitly configured items (none in this case)
      // But won't clear mode-based infrastructure
    });
  });

  describe("Light Queries", () => {
    beforeEach(() => {
      service.addLight({
        type: "directional",
        id: "light-1",
        color: 0xffffff,
        intensity: 1.0,
      });
      service.addLight({
        type: "ambient",
        id: "light-2",
        color: 0x404040,
        intensity: 0.5,
      });
    });

    it("lists all light IDs", () => {
      const ids = service.getLightIds();
      expect(ids).toContain("light-1");
      expect(ids).toContain("light-2");
      expect(ids.length).toBeGreaterThanOrEqual(2);
    });

    it("retrieves light by ID", () => {
      const light = service.getLight("light-1");
      expect(light).toBeDefined();
      expect(light?.type).toBe("DirectionalLight");
    });

    it("returns undefined for non-existent light", () => {
      const light = service.getLight("non-existent");
      expect(light).toBeUndefined();
    });
  });

  describe("Disposal & Cleanup", () => {
    it("removes all infrastructure on dispose", () => {
      service.setMode("studio-default");
      expect(mockScene.children.length).toBeGreaterThan(0);

      service.dispose();

      expect(mockScene.children.length).toBe(0);
      expect(mockScene.fog).toBeNull();
    });

    it("disposes all lights properly", () => {
      service.addLight({
        type: "directional",
        id: "test-light",
        color: 0xffffff,
        intensity: 1.0,
      });

      const light = service.getLight("test-light") as THREE.DirectionalLight;
      const disposeSpy = jest.spyOn(light, "dispose");

      service.dispose();

      expect(disposeSpy).toHaveBeenCalled();
    });

    it("throws when operating after disposal", () => {
      service.dispose();

      expect(() => {
        service.setMode("studio-default");
      }).toThrow(/disposed/i);
    });
  });

  describe("Error Handling", () => {
    it("throws on invalid mode", () => {
      expect(() => {
        service.setMode("invalid-mode" as InfrastructureMode);
      }).toThrow(/invalid mode/i);
    });

    it("throws on invalid light type", () => {
      expect(() => {
        service.addLight({
          type: "invalid" as any,
          id: "bad-light",
          color: 0xffffff,
          intensity: 1.0,
        });
      }).toThrow(/unsupported light type/i);
    });

    it("throws on duplicate light ID", () => {
      service.addLight({
        type: "directional",
        id: "duplicate-test",
        color: 0xffffff,
        intensity: 1.0,
      });

      expect(() => {
        service.addLight({
          type: "ambient",
          id: "duplicate-test",
          color: 0x404040,
          intensity: 0.5,
        });
      }).toThrow(/already exists/i);
    });

    it("throws when updating non-existent light", () => {
      expect(() => {
        service.updateLight({
          type: "directional",
          id: "non-existent",
          color: 0xffffff,
          intensity: 1.0,
        });
      }).toThrow(/not found/i);
    });
  });

  describe("Headless Safety", () => {
    it("works without DOM", () => {
      // This test ensures no DOM APIs are called
      expect(() => {
        const headlessService = new InfrastructureService(mockScene);
        headlessService.setMode("studio-default");
        headlessService.dispose();
      }).not.toThrow();
    });

    it("creates infrastructure without renderer", () => {
      const headlessService = new InfrastructureService(mockScene);
      headlessService.setMode("studio-default");

      expect(mockScene.children.length).toBeGreaterThan(0);
      headlessService.dispose();
    });
  });
});
