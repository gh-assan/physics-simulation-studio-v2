import type { ILogger } from "@interfaces/ILogger";
import { CameraControlsService } from "@rendering/CameraControlsService";
import type { ICameraControlsService } from "@rendering/CameraControlsServiceTypes";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// Mock implementation matches OrbitControls API
jest.mock("three/examples/jsm/controls/OrbitControls.js", () => {
  return {
    OrbitControls: jest.fn().mockImplementation((camera: any, domElement?: any) => {
      const mockControls = {
        enabled: true,
        enableDamping: false,
        dampingFactor: 0.05,
        enableZoom: true,
        enableRotate: true,
        enablePan: true,
        minDistance: 0,
        maxDistance: Number.POSITIVE_INFINITY,
        target: new THREE.Vector3(0, 0, 0),
        object: camera,
        update: jest.fn(),
        dispose: jest.fn(),
      };
      return mockControls;
    }),
  };
});

describe("CameraControlsService", () => {
  let service: ICameraControlsService;
  let mockCamera: THREE.PerspectiveCamera;
  let mockLogger: ILogger;
  let mockDomElement: HTMLElement;

  beforeEach(() => {
    mockCamera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
    mockCamera.position.set(10, 10, 10);

    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      debug: jest.fn(),
      setLevel: jest.fn(),
      getLevel: jest.fn(),
    };

    mockDomElement = document.createElement("div");

    service = new CameraControlsService(mockCamera, mockLogger);
  });

  afterEach(() => {
    service.dispose();
  });

  describe("Construction", () => {
    it("creates service in unmounted state", () => {
      expect(service.isMounted()).toBe(false);
    });

    it("creates service without DOM element", () => {
      expect(() => new CameraControlsService(mockCamera, mockLogger)).not.toThrow();
    });

    it("initializes with camera reference", () => {
      expect(service.getCamera()).toBe(mockCamera);
    });
  });

  describe("Mounting", () => {
    it("mounts controls to DOM element", () => {
      service.mount(mockDomElement);
      expect(service.isMounted()).toBe(true);
    });

    it("enables controls after mounting", () => {
      service.mount(mockDomElement);
      expect(service.isEnabled()).toBe(true);
    });

    it("throws error if mounting twice", () => {
      service.mount(mockDomElement);
      expect(() => service.mount(mockDomElement)).toThrow("Already mounted");
    });

    it("throws error if mounting after disposal", () => {
      service.dispose();
      expect(() => service.mount(mockDomElement)).toThrow("Service has been disposed");
    });

    it("creates OrbitControls with camera and element", () => {
      service.mount(mockDomElement);
      const controls = service.getControls();
      expect(controls).toBeDefined();
      expect(controls!.object).toBe(mockCamera);
    });

    it("enables damping by default", () => {
      service.mount(mockDomElement);
      const controls = service.getControls();
      expect(controls!.enableDamping).toBe(true);
    });

    it("sets default damping factor", () => {
      service.mount(mockDomElement);
      const controls = service.getControls();
      expect(controls!.dampingFactor).toBe(0.05);
    });
  });

  describe("Control Access", () => {
    it("returns undefined when not mounted", () => {
      expect(service.getControls()).toBeUndefined();
    });

    it("returns OrbitControls after mounting", () => {
      service.mount(mockDomElement);
      const controls = service.getControls();
      expect(controls).toBeDefined();
      expect(typeof controls).toBe("object");
    });

    it("returns same controls instance on multiple calls", () => {
      service.mount(mockDomElement);
      const controls1 = service.getControls();
      const controls2 = service.getControls();
      expect(controls1).toBe(controls2);
    });
  });

  describe("Enable/Disable", () => {
    beforeEach(() => {
      service.mount(mockDomElement);
    });

    it("enables controls", () => {
      service.disable();
      service.enable();
      expect(service.isEnabled()).toBe(true);
    });

    it("disables controls", () => {
      service.disable();
      expect(service.isEnabled()).toBe(false);
    });

    it("toggles enabled state on controls", () => {
      const controls = service.getControls()!;
      service.disable();
      expect(controls.enabled).toBe(false);
      service.enable();
      expect(controls.enabled).toBe(true);
    });

    it("is idempotent when enabling already enabled", () => {
      service.enable();
      service.enable();
      expect(service.isEnabled()).toBe(true);
    });

    it("is idempotent when disabling already disabled", () => {
      service.disable();
      service.disable();
      expect(service.isEnabled()).toBe(false);
    });

    it("throws when enabling before mounting", () => {
      const unmountedService = new CameraControlsService(mockCamera, mockLogger);
      expect(() => unmountedService.enable()).toThrow("Controls not mounted");
    });

    it("throws when disabling before mounting", () => {
      const unmountedService = new CameraControlsService(mockCamera, mockLogger);
      expect(() => unmountedService.disable()).toThrow("Controls not mounted");
    });
  });

  describe("Target Management", () => {
    beforeEach(() => {
      service.mount(mockDomElement);
    });

    it("sets target position", () => {
      service.setTarget(5, 10, 15);
      const target = service.getTarget();
      expect(target.x).toBe(5);
      expect(target.y).toBe(10);
      expect(target.z).toBe(15);
    });

    it("updates controls target", () => {
      service.setTarget(1, 2, 3);
      const controls = service.getControls()!;
      expect(controls.target.x).toBe(1);
      expect(controls.target.y).toBe(2);
      expect(controls.target.z).toBe(3);
    });

    it("returns target copy", () => {
      service.setTarget(1, 2, 3);
      const target = service.getTarget();
      target.x = 999;
      expect(service.getTarget().x).toBe(1);
    });

    it("throws when setting target before mounting", () => {
      const unmountedService = new CameraControlsService(mockCamera, mockLogger);
      expect(() => unmountedService.setTarget(0, 0, 0)).toThrow("Controls not mounted");
    });
  });

  describe("Camera Presets", () => {
    beforeEach(() => {
      service.mount(mockDomElement);
    });

    it("applies top preset", () => {
      service.setPreset("top");
      const pos = mockCamera.position;
      expect(pos.x).toBe(0);
      expect(pos.y).toBeGreaterThan(0);
      expect(pos.z).toBe(0);
    });

    it("applies front preset", () => {
      service.setPreset("front");
      const pos = mockCamera.position;
      expect(pos.x).toBe(0);
      expect(pos.y).toBe(0);
      expect(pos.z).toBeGreaterThan(0);
    });

    it("applies side preset", () => {
      service.setPreset("side");
      const pos = mockCamera.position;
      expect(pos.x).toBeGreaterThan(0);
      expect(pos.y).toBe(0);
      expect(pos.z).toBe(0);
    });

    it("applies isometric preset", () => {
      service.setPreset("isometric");
      const pos = mockCamera.position;
      expect(pos.x).toBeGreaterThan(0);
      expect(pos.y).toBeGreaterThan(0);
      expect(pos.z).toBeGreaterThan(0);
    });

    it("maintains distance for all presets", () => {
      const distance = 20;
      service.setPreset("top", distance);
      expect(mockCamera.position.length()).toBeCloseTo(distance, 1);

      service.setPreset("front", distance);
      expect(mockCamera.position.length()).toBeCloseTo(distance, 1);

      service.setPreset("side", distance);
      expect(mockCamera.position.length()).toBeCloseTo(distance, 1);

      service.setPreset("isometric", distance);
      expect(mockCamera.position.length()).toBeCloseTo(distance, 1);
    });

    it("uses default distance when not specified", () => {
      service.setPreset("top");
      expect(mockCamera.position.length()).toBeGreaterThan(0);
    });

    it("throws error for unknown preset", () => {
      expect(() => service.setPreset("invalid" as any)).toThrow("Unknown preset");
    });

    it("throws when setting preset before mounting", () => {
      const unmountedService = new CameraControlsService(mockCamera, mockLogger);
      expect(() => unmountedService.setPreset("top")).toThrow("Controls not mounted");
    });

    it("updates camera.lookAt to target", () => {
      const lookAtSpy = jest.spyOn(mockCamera, "lookAt");
      service.setTarget(5, 5, 5);
      service.setPreset("top");
      expect(lookAtSpy).toHaveBeenCalledWith(5, 5, 5);
    });
  });

  describe("Frame Update", () => {
    beforeEach(() => {
      service.mount(mockDomElement);
    });

    it("calls controls.update()", () => {
      const controls = service.getControls()!;
      const updateSpy = jest.spyOn(controls, "update");
      service.update();
      expect(updateSpy).toHaveBeenCalledTimes(1);
    });

    it("does nothing when not mounted", () => {
      const unmountedService = new CameraControlsService(mockCamera, mockLogger);
      expect(() => unmountedService.update()).not.toThrow();
    });

    it("does nothing when disposed", () => {
      service.dispose();
      expect(() => service.update()).not.toThrow();
    });

    it("updates multiple times per frame", () => {
      const controls = service.getControls()!;
      const updateSpy = jest.spyOn(controls, "update");
      service.update();
      service.update();
      service.update();
      expect(updateSpy).toHaveBeenCalledTimes(3);
    });
  });

  describe("Options Configuration", () => {
    beforeEach(() => {
      service.mount(mockDomElement);
    });

    it("sets zoom enabled", () => {
      service.setOptions({ enableZoom: false });
      expect(service.getControls()!.enableZoom).toBe(false);
    });

    it("sets rotate enabled", () => {
      service.setOptions({ enableRotate: false });
      expect(service.getControls()!.enableRotate).toBe(false);
    });

    it("sets pan enabled", () => {
      service.setOptions({ enablePan: false });
      expect(service.getControls()!.enablePan).toBe(false);
    });

    it("sets min distance", () => {
      service.setOptions({ minDistance: 5 });
      expect(service.getControls()!.minDistance).toBe(5);
    });

    it("sets max distance", () => {
      service.setOptions({ maxDistance: 100 });
      expect(service.getControls()!.maxDistance).toBe(100);
    });

    it("sets multiple options at once", () => {
      service.setOptions({
        enableZoom: false,
        enablePan: false,
        minDistance: 10,
        maxDistance: 50,
      });
      const controls = service.getControls()!;
      expect(controls.enableZoom).toBe(false);
      expect(controls.enablePan).toBe(false);
      expect(controls.minDistance).toBe(10);
      expect(controls.maxDistance).toBe(50);
    });

    it("throws when setting options before mounting", () => {
      const unmountedService = new CameraControlsService(mockCamera, mockLogger);
      expect(() => unmountedService.setOptions({ enableZoom: false })).toThrow("Controls not mounted");
    });

    it("validates min distance is non-negative", () => {
      expect(() => service.setOptions({ minDistance: -5 })).toThrow("minDistance must be >= 0");
    });

    it("validates max distance is greater than min", () => {
      service.setOptions({ minDistance: 10 });
      expect(() => service.setOptions({ maxDistance: 5 })).toThrow("maxDistance must be > minDistance");
    });
  });

  describe("Disposal", () => {
    it("disposes unmounted service safely", () => {
      expect(() => service.dispose()).not.toThrow();
    });

    it("disposes mounted service", () => {
      service.mount(mockDomElement);
      const controls = service.getControls()!;
      const disposeSpy = jest.spyOn(controls, "dispose");
      service.dispose();
      expect(disposeSpy).toHaveBeenCalledTimes(1);
    });

    it("is idempotent", () => {
      service.mount(mockDomElement);
      service.dispose();
      expect(() => service.dispose()).not.toThrow();
    });

    it("prevents operations after disposal", () => {
      service.dispose();
      expect(() => service.mount(mockDomElement)).toThrow("Service has been disposed");
    });

    it("clears controls reference", () => {
      service.mount(mockDomElement);
      service.dispose();
      expect(service.getControls()).toBeUndefined();
    });

    it("marks as not mounted after disposal", () => {
      service.mount(mockDomElement);
      service.dispose();
      expect(service.isMounted()).toBe(false);
    });

    it("logs disposal", () => {
      service.mount(mockDomElement);
      service.dispose();
      expect(mockLogger.debug).toHaveBeenCalledWith("CameraControlsService disposed");
    });
  });

  describe("Error Handling", () => {
    it("throws on operations when disposed", () => {
      service.dispose();
      expect(() => service.enable()).toThrow("Service has been disposed");
      expect(() => service.disable()).toThrow("Service has been disposed");
      expect(() => service.setTarget(0, 0, 0)).toThrow("Service has been disposed");
      expect(() => service.setPreset("top")).toThrow("Service has been disposed");
      expect(() => service.setOptions({})).toThrow("Service has been disposed");
    });

    it("throws on operations when not mounted", () => {
      expect(() => service.enable()).toThrow("Controls not mounted");
      expect(() => service.disable()).toThrow("Controls not mounted");
      expect(() => service.setTarget(0, 0, 0)).toThrow("Controls not mounted");
      expect(() => service.setPreset("top")).toThrow("Controls not mounted");
      expect(() => service.setOptions({})).toThrow("Controls not mounted");
    });
  });
});
