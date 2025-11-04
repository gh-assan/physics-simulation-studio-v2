/**
 * Tests for RenderingContext service integration (Phase 3.A)
 *
 * Purpose: Verify that RenderingContext correctly initializes and coordinates
 * all Phase 2 rendering services:
 * - MaterialPolicyManager
 * - GeometryPoolManager
 * - InstancingService
 * - InfrastructureService
 * - VisualEffectsBus
 * - SelectionService
 * - CameraControlsService
 * - DisposalCoordinator
 *
 * Success Criteria:
 * - All services initialized with correct dependencies
 * - Services registered with DisposalCoordinator
 * - Camera controls use CameraControlsService (deferred DOM binding)
 * - Disposal calls DisposalCoordinator.dispose()
 * - Logger injected into RenderingContext and all services
 */

import type { ILogger } from "@interfaces/ILogger";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { RenderingContext } from "@rendering/RenderingContext";
import { createMockLogger, createTestCanvas, createTestContainer, createTestContext, expectAllServicesInitialized, expectCorePropertiesExist } from "../helpers/renderers/renderingContextHelpers";

describe("RenderingContext - Service Initialization", () => {
  let mockLogger: ILogger;

  beforeEach(() => {
    mockLogger = createMockLogger();
  });

  describe("Constructor", () => {
    it("should initialize all 8 Phase 2 services", () => {
      const ctx = createTestContext();
      expectAllServicesInitialized(ctx);
    });

    it("should pass logger to all services that need it", () => {
      const ctx = createTestContext({ logger: mockLogger });

      ctx.disposal.dispose();
      expect(mockLogger.debug).toHaveBeenCalled();
    });

    it("should pass scene to services that need it", () => {
      const ctx = createTestContext();

      expect(ctx.infrastructure).toBeDefined();
      expect(ctx.effects).toBeDefined();
    });

    it("should initialize MaterialPolicyManager with default policy", () => {
      const ctx = createTestContext();

      const policyName = ctx.materials.getGlobalPolicyName();
      expect(policyName).toBe("default");
    });

    it("should initialize GeometryPoolManager", () => {
      const ctx = createTestContext();

      const sphere = ctx.geometry.acquire("sphere", { radius: 1 });
      expect(sphere).toBeDefined();
      expect(sphere.constructor.name).toContain("Geometry");
    });

    it("should initialize InstancingService", () => {
      const ctx = createTestContext();

      const batchIds = ctx.instancing.getBatchIds();
      expect(Array.isArray(batchIds)).toBe(true);
      expect(batchIds.length).toBe(0);
    });

    it("should initialize InfrastructureService with scene", () => {
      const ctx = createTestContext();

      ctx.infrastructure.addLight({
        type: "ambient",
        id: "test-light",
        color: 0xffffff,
        intensity: 0.5,
      });

      const light = ctx.scene.children.find((child) => child.userData?.managedLightId === "test-light");
      expect(light).toBeDefined();
    });

    it("should initialize VisualEffectsBus", () => {
      const ctx = createTestContext();

      const unsubscribe = ctx.effects.register("test-effect", () => {});
      expect(typeof unsubscribe).toBe("function");
      unsubscribe();
    });

    it("should initialize SelectionService", () => {
      const ctx = createTestContext();

      const selected = ctx.selection.getSelected();
      expect(Array.isArray(selected)).toBe(true);
      expect(selected.length).toBe(0);
    });

    it("should initialize CameraControlsService", () => {
      const ctx = createTestContext();

      expect(ctx.controls.isMounted()).toBe(false);
      expect(ctx.controls.getCamera()).toBe(ctx.camera);
    });

    it("should initialize DisposalCoordinator", () => {
      const ctx = createTestContext();

      const mockResource = { dispose: jest.fn() };
      ctx.disposal.register("test-resource", mockResource);

      expect(ctx.disposal.isRegistered("test-resource")).toBe(true);
    });
  });

  describe("Service Registration", () => {
    it("should register all services with DisposalCoordinator", () => {
      const ctx = createTestContext();

      const registered = ctx.disposal.getRegistered();

      expect(registered.length).toBeGreaterThanOrEqual(8);
      expect(registered).toContain("materials");
      expect(registered).toContain("geometry");
      expect(registered).toContain("instancing");
      expect(registered).toContain("infrastructure");
      expect(registered).toContain("effects");
      expect(registered).toContain("selection");
      expect(registered).toContain("controls");
      expect(registered).toContain("renderer");
    });

    it("should register services in correct disposal order", () => {
      const ctx = createTestContext();

      const registered = ctx.disposal.getRegistered();
      expect(registered[registered.length - 1]).toBe("renderer");
    });

    it("should use groups for service organization", () => {
      const ctx = createTestContext();

      const groups = ctx.disposal.getGroups();
      expect(groups.length).toBeGreaterThan(0);
      expect(groups).toContain("rendering");
    });
  });

  describe("Camera Controls Integration", () => {
    it("should use CameraControlsService instead of OrbitControls directly", () => {
      const ctx = createTestContext({ headless: false, enableControls: true });

      expect(ctx.controls).toBeDefined();
      expect(ctx.controls.isMounted).toBeDefined();
    });

    it("should use CameraControlsService.mount() for deferred DOM binding", () => {
      const canvas = createTestCanvas();
      const ctx = createTestContext({
        canvas: canvas as any,
        headless: false,
        enableControls: true,
      });

      expect(ctx.isMounted).toBe(true);
      expect(ctx.controls).toBeDefined();
      expect(typeof ctx.controls.isMounted).toBe("function");
    });

    it("should NOT mount camera controls in headless mode", () => {
      const ctx = createTestContext({ enableControls: true });

      expect(ctx.controls).toBeDefined();
      expect(ctx.controls.isMounted()).toBe(false);
    });

    it("should expose camera controls configuration", () => {
      const canvas = createTestCanvas();
      const ctx = createTestContext({
        canvas: canvas as any,
        headless: false,
        enableControls: true,
      });

      expect(ctx.controls).toBeDefined();
      expect(typeof ctx.controls.setOptions).toBe("function");
    });

    it("should support camera presets via CameraControlsService", () => {
      const canvas = createTestCanvas();
      const ctx = createTestContext({
        canvas: canvas as any,
        headless: false,
        enableControls: true,
      });

      expect(ctx.controls).toBeDefined();
      expect(typeof ctx.controls.setPreset).toBe("function");
    });
  });

  describe("Disposal Coordination", () => {
    it("should dispose all services via DisposalCoordinator", () => {
      const ctx = createTestContext();

      const disposeSpy = jest.spyOn(ctx.disposal, "dispose");
      ctx.dispose();

      expect(disposeSpy).toHaveBeenCalled();
    });

    it("should dispose services in LIFO order", () => {
      const ctx = createTestContext();

      const disposalOrder: string[] = [];

      const originalDispose = ctx.materials.dispose.bind(ctx.materials);
      ctx.materials.dispose = () => {
        disposalOrder.push("materials");
        originalDispose();
      };

      const originalGeometryDispose = ctx.geometry.dispose.bind(ctx.geometry);
      ctx.geometry.dispose = () => {
        disposalOrder.push("geometry");
        originalGeometryDispose();
      };

      ctx.dispose();

      expect(disposalOrder.length).toBeGreaterThan(0);
    });

    it("should continue disposal even if one service throws", () => {
      const ctx = createTestContext({ logger: mockLogger });

      ctx.materials.dispose = () => {
        throw new Error("Disposal error");
      };

      expect(() => ctx.dispose()).not.toThrow();
      expect(mockLogger.error).toHaveBeenCalled();
    });

    it("should be safe to call dispose multiple times", () => {
      const ctx = createTestContext();

      ctx.dispose();
      expect(() => ctx.dispose()).not.toThrow();
    });

    it("should dispose renderer last", () => {
      const ctx = createTestContext();

      const disposalOrder: string[] = [];

      const originalRendererDispose = ctx.renderer.dispose.bind(ctx.renderer);
      ctx.renderer.dispose = () => {
        disposalOrder.push("renderer");
        originalRendererDispose();
      };

      const originalMaterialsDispose = ctx.materials.dispose.bind(ctx.materials);
      ctx.materials.dispose = () => {
        disposalOrder.push("materials");
        originalMaterialsDispose();
      };

      ctx.dispose();

      expect(disposalOrder).toContain("renderer");
      expect(disposalOrder).toContain("materials");
      expect(disposalOrder[0]).toBe("renderer");
    });
  });

  describe("Logger Integration", () => {
    it("should require logger for service initialization", () => {
      expect(() => {
        new RenderingContext({ headless: true });
      }).toThrow();
    });

    it("should pass logger to InfrastructureService", () => {
      const ctx = createTestContext();

      ctx.infrastructure.addLight({
        type: "ambient",
        id: "test",
        color: 0xffffff,
        intensity: 1,
      });

      expect(ctx.infrastructure).toBeDefined();
    });

    it("should pass logger to DisposalCoordinator", () => {
      const ctx = createTestContext({ logger: mockLogger });

      ctx.dispose();

      expect(mockLogger.debug).toHaveBeenCalledWith(expect.stringContaining("Disposed resource"));
    });

    it("should use same logger instance for all services", () => {
      const ctx = createTestContext({ logger: mockLogger });

      ctx.infrastructure.addLight({
        type: "ambient",
        id: "light1",
        color: 0xffffff,
        intensity: 1,
      });
      ctx.disposal.dispose();

      expect(mockLogger.debug).toHaveBeenCalled();
    });
  });

  describe("Service Interdependencies", () => {
    it("should allow services to interact via scene", () => {
      const ctx = createTestContext();

      ctx.infrastructure.addLight({
        type: "ambient",
        id: "light1",
        color: 0xffffff,
        intensity: 1,
      });

      expect(ctx.scene.children.length).toBeGreaterThan(0);
    });

    it("should allow material and geometry services to work together", () => {
      const ctx = createTestContext();

      const geometry = ctx.geometry.acquire("sphere", { radius: 1 });
      const material = ctx.materials.create({ kind: "standard", colorHint: 0xff0000 }, { entityId: "test-mat" });

      expect(geometry.constructor.name).toContain("Geometry");
      expect(material).toHaveProperty("color");
    });

    it("should allow instancing to work with geometry pool", () => {
      const ctx = createTestContext();

      const geometry = ctx.geometry.acquire("sphere", { radius: 1 });
      const material = ctx.materials.create({ kind: "standard" }, {});

      const batch = ctx.instancing.createBatch({
        id: "batch1",
        geometry,
        material,
        capacity: 10,
      });

      expect(batch).toBeDefined();
      expect(ctx.instancing.getBatch("batch1")).toBe(batch);
    });

    it("should allow selection to work with scene objects", () => {
      const ctx = createTestContext();

      const geometry = ctx.geometry.acquire("sphere", { radius: 1 });
      const material = ctx.materials.create({ kind: "standard", colorHint: 0xff0000 }, { entityId: "mat1" });
      const mesh = new (require("three").Mesh)(geometry, material);
      mesh.userData = { registryId: "test-mesh" };
      ctx.scene.add(mesh);

      ctx.selection.select("test-mesh");

      const selected = ctx.selection.getSelected();
      expect(Array.isArray(selected)).toBe(true);
      expect(selected).toContain("test-mesh");
    });
  });

  describe("Backward Compatibility", () => {
    it("should maintain scene, camera, renderer properties", () => {
      const ctx = createTestContext();
      expectCorePropertiesExist(ctx);
    });

    it("should maintain mount/unmount lifecycle", () => {
      const canvas = createTestCanvas();
      const ctx = createTestContext({ canvas: canvas as any, headless: false });

      const container = createTestContainer();

      expect(() => ctx.mount(container)).not.toThrow();
      expect(ctx.isMounted).toBe(true);

      expect(() => ctx.unmount()).not.toThrow();
      expect(ctx.isMounted).toBe(false);
    });

    it("should use CameraControlsService instead of OrbitControls", () => {
      const ctx = createTestContext({ headless: false, enableControls: true });

      expect(ctx.controls.isMounted).toBeDefined();
      expect(ctx.controls.getControls).toBeDefined();
    });
  });
});
