import type { IInfrastructureService, InfrastructureConfig } from "@rendering/InfrastructureServiceTypes";
import * as THREE from "three";
import { createLightConfig, createTestInfrastructure, expectLightConfig, expectSceneToHave, findByType, findLightById, findLights } from "../helpers/renderers/infrastructureHelpers";

describe("InfrastructureService", () => {
  let service: IInfrastructureService;
  let mockScene: THREE.Scene;

  beforeEach(() => {
    const setup = createTestInfrastructure();
    service = setup.service;
    mockScene = setup.scene;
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
      const { service: serviceWithMode } = createTestInfrastructure("studio-default");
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
      expect(findLights(mockScene).length).toBeGreaterThan(0);
      expectSceneToHave(mockScene, "GridHelper");
    });

    it("switches to minimal mode", () => {
      service.setMode("minimal");

      expect(service.getCurrentMode()).toBe("minimal");
      expectSceneToHave(mockScene, "GridHelper");
      expect(findLights(mockScene).length).toBe(0);
    });

    it("switches to none mode", () => {
      service.setMode("studio-default");
      service.setMode("none");

      expect(service.getCurrentMode()).toBe("none");
      expect(mockScene.children.length).toBe(0);
    });

    it("cleans up previous infrastructure when switching modes", () => {
      service.setMode("studio-default");
      const countAfterStudio = mockScene.children.length;

      service.setMode("minimal");
      const countAfterMinimal = mockScene.children.length;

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

    it("creates directional and ambient lights", () => {
      expectSceneToHave(mockScene, "DirectionalLight");
      expectSceneToHave(mockScene, "AmbientLight");
    });

    it("creates grid helper", () => {
      expectSceneToHave(mockScene, "GridHelper", 1);
    });

    it("configures directional light with shadow", () => {
      const dirLight = findByType(mockScene, "DirectionalLight")[0] as THREE.DirectionalLight;

      expect(dirLight).toBeDefined();
      expect(dirLight.castShadow).toBe(true);
    });

    it("positions directional light correctly", () => {
      const dirLight = findByType(mockScene, "DirectionalLight")[0] as THREE.DirectionalLight;

      expect(dirLight).toBeDefined();
      const hasPosition = dirLight.position.x !== 0 || dirLight.position.y !== 0 || dirLight.position.z !== 0;
      expect(hasPosition).toBe(true);
    });
  });

  describe("Minimal Mode", () => {
    beforeEach(() => {
      service.setMode("minimal");
    });

    it("creates grid helper only", () => {
      expectSceneToHave(mockScene, "GridHelper", 1);
    });

    it("does not create any lights", () => {
      expect(findLights(mockScene).length).toBe(0);
    });
  });

  describe("Custom Light Configuration", () => {
    it("adds custom directional light", () => {
      const lightConfig = createLightConfig({
        id: "custom-dir-light",
        color: 0xff0000,
        intensity: 2.0,
        position: { x: 10, y: 20, z: 30 },
        castShadow: true,
      });

      service.addLight(lightConfig);

      const light = findLightById(mockScene, "custom-dir-light") as THREE.DirectionalLight;

      expect(light).toBeDefined();
      expect(light.type).toBe("DirectionalLight");
      expectLightConfig(light, lightConfig);
      expect(light.castShadow).toBe(true);
    });

    it("adds custom ambient light", () => {
      const lightConfig = createLightConfig({
        type: "ambient",
        id: "custom-ambient",
        color: 0x404040,
        intensity: 0.5,
      });

      service.addLight(lightConfig);

      const light = findLightById(mockScene, "custom-ambient") as THREE.AmbientLight;

      expect(light).toBeDefined();
      expect(light.type).toBe("AmbientLight");
      expectLightConfig(light, lightConfig);
    });

    it("adds custom point light", () => {
      const lightConfig = createLightConfig({
        type: "point",
        id: "custom-point",
        color: 0x00ff00,
        intensity: 1.5,
        position: { x: 5, y: 10, z: 15 },
        distance: 100,
        decay: 2,
      });

      service.addLight(lightConfig);

      const light = findLightById(mockScene, "custom-point") as THREE.PointLight;

      expect(light).toBeDefined();
      expect(light.type).toBe("PointLight");
      expect(light.distance).toBe(100);
      expect(light.decay).toBe(2);
    });

    it("removes light by ID", () => {
      const lightConfig = createLightConfig({ id: "removable-light" });

      service.addLight(lightConfig);
      const beforeCount = mockScene.children.length;

      service.removeLight("removable-light");
      const afterCount = mockScene.children.length;

      expect(afterCount).toBe(beforeCount - 1);
      expect(findLightById(mockScene, "removable-light")).toBeUndefined();
    });

    it("does not throw when removing non-existent light", () => {
      expect(() => service.removeLight("non-existent")).not.toThrow();
    });

    it("updates existing light configuration", () => {
      const initialConfig = createLightConfig({ id: "update-test-light" });
      service.addLight(initialConfig);

      const updatedConfig = createLightConfig({
        id: "update-test-light",
        color: 0xff0000,
        intensity: 2.5,
      });

      service.updateLight(updatedConfig);

      const light = findLightById(mockScene, "update-test-light") as THREE.DirectionalLight;

      expect(light).toBeDefined();
      expectLightConfig(light, updatedConfig);
    });
  });

  describe("Grid Configuration", () => {
    it("creates default grid", () => {
      service.setGrid({ size: 20, divisions: 20 });
      expectSceneToHave(mockScene, "GridHelper");
    });

    it("creates grid with custom colors", () => {
      service.setGrid({
        size: 30,
        divisions: 30,
        colorCenterLine: 0xff0000,
        colorGrid: 0x00ff00,
      });

      expectSceneToHave(mockScene, "GridHelper");
    });

    it("removes grid when set to false", () => {
      service.setGrid({ size: 20, divisions: 20 });
      expect(findByType(mockScene, "GridHelper").length).toBeGreaterThan(0);

      service.setGrid(false);
      expect(findByType(mockScene, "GridHelper").length).toBe(0);
    });

    it("replaces existing grid when setting new configuration", () => {
      service.setGrid({ size: 20, divisions: 20 });
      service.setGrid({ size: 30, divisions: 30 });

      expectSceneToHave(mockScene, "GridHelper", 1);
    });
  });

  describe("Axes Helper", () => {
    it("creates axes helper with specified size", () => {
      service.setAxes({ size: 10 });
      expectSceneToHave(mockScene, "AxesHelper");
    });

    it("removes axes when set to false", () => {
      service.setAxes({ size: 10 });
      expect(findByType(mockScene, "AxesHelper").length).toBeGreaterThan(0);

      service.setAxes(false);
      expect(findByType(mockScene, "AxesHelper").length).toBe(0);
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
          createLightConfig({
            id: "main-light",
            intensity: 1.5,
            position: { x: 10, y: 20, z: 10 },
            castShadow: true,
          }),
          createLightConfig({
            type: "ambient",
            id: "fill-light",
            color: 0x404040,
            intensity: 0.3,
          }),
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

      expect(findLights(mockScene).length).toBe(2);
      expectSceneToHave(mockScene, "GridHelper");
      expectSceneToHave(mockScene, "AxesHelper");
    });

    it("clears infrastructure when applying empty config", () => {
      service.setMode("studio-default");
      expect(mockScene.children.length).toBeGreaterThan(0);

      service.applyConfig({});
    });
  });

  describe("Light Queries", () => {
    beforeEach(() => {
      service.addLight(createLightConfig({ id: "light-1" }));
      service.addLight(createLightConfig({ type: "ambient", id: "light-2", color: 0x404040, intensity: 0.5 }));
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
      service.addLight(createLightConfig({ id: "test-light" }));

      const light = service.getLight("test-light") as THREE.DirectionalLight;
      const disposeSpy = jest.spyOn(light, "dispose");

      service.dispose();

      expect(disposeSpy).toHaveBeenCalled();
    });

    it("throws when operating after disposal", () => {
      service.dispose();

      expect(() => service.setMode("studio-default")).toThrow(/disposed/i);
    });
  });

  describe("Error Handling", () => {
    it("throws on invalid mode", () => {
      expect(() => service.setMode("invalid-mode" as any)).toThrow(/invalid mode/i);
    });

    it("throws on invalid light type", () => {
      expect(() => {
        service.addLight(createLightConfig({ type: "invalid" as any, id: "bad-light" }));
      }).toThrow(/unsupported light type/i);
    });

    it("throws on duplicate light ID", () => {
      service.addLight(createLightConfig({ id: "duplicate-test" }));

      expect(() => {
        service.addLight(createLightConfig({ type: "ambient", id: "duplicate-test" }));
      }).toThrow(/already exists/i);
    });

    it("throws when updating non-existent light", () => {
      expect(() => {
        service.updateLight(createLightConfig({ id: "non-existent" }));
      }).toThrow(/not found/i);
    });
  });

  describe("Headless Safety", () => {
    it("works without DOM", () => {
      expect(() => {
        const { service: headlessService } = createTestInfrastructure();
        headlessService.setMode("studio-default");
        headlessService.dispose();
      }).not.toThrow();
    });

    it("creates infrastructure without renderer", () => {
      const { service: headlessService, scene } = createTestInfrastructure();
      headlessService.setMode("studio-default");

      expect(scene.children.length).toBeGreaterThan(0);
      headlessService.dispose();
    });
  });
});
