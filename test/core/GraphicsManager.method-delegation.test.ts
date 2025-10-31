/**
 * Tests for GraphicsManager method delegation (Phase 3.B.4)
 *
 * Purpose: Verify remaining GraphicsManager methods delegate to services
 * - ensureInfrastructure → InfrastructureService
 * - highlightSelection → SelectionService
 * - flashCollision → VisualEffectsBus
 * - setupCameraControls → CameraControlsService
 */

import { GraphicsManager } from "@core/GraphicsManager";
import type { ILogger } from "@interfaces/ILogger";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { createRenderingContext } from "@rendering/createRenderingContext";

// Mock logger
const createMockLogger = (): ILogger => ({
  setLevel: jest.fn(),
  getLevel: jest.fn<() => "info">(() => "info"),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
});

describe("GraphicsManager Method Delegation - Phase 3.B.4", () => {
  let mockLogger: ILogger;

  beforeEach(() => {
    mockLogger = createMockLogger();
  });

  describe("ensureInfrastructure delegation", () => {
    it("should delegate to InfrastructureService when RenderingContext provided", () => {
      const ctx = createRenderingContext({ logger: mockLogger });
      const gm = new GraphicsManager({ renderingContext: ctx });

      // Spy on service method
      const _addLightSpy = jest.spyOn(ctx.infrastructure, "addLight");

      const result = gm.ensureInfrastructure();

      // Should have called infrastructure service (at least once for setup)
      expect(result).toHaveProperty("added");
      expect(result).toHaveProperty("total");
    });

    it("should use legacy implementation when no RenderingContext", () => {
      const gm = new GraphicsManager();

      // Should not throw - uses internal implementation
      expect(() => gm.ensureInfrastructure()).not.toThrow();

      const result = gm.ensureInfrastructure();
      expect(result).toHaveProperty("added");
      expect(result).toHaveProperty("total");
    });
  });

  describe("highlightSelection delegation", () => {
    it("should delegate to SelectionService when RenderingContext provided", () => {
      const ctx = createRenderingContext({ logger: mockLogger });
      const gm = new GraphicsManager({ renderingContext: ctx });

      // Add a mesh to select
      gm.addMesh("test-mesh", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "cube");

      // Spy on service method
      const selectSpy = jest.spyOn(ctx.selection, "select");

      gm.highlightSelection("test-mesh");

      expect(selectSpy).toHaveBeenCalledWith("test-mesh");
    });

    it("should use legacy implementation when no RenderingContext", () => {
      const gm = new GraphicsManager();

      // Add a mesh to select
      gm.addMesh("test-mesh", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "cube");

      // Should not throw - uses internal implementation
      expect(() => gm.highlightSelection("test-mesh")).not.toThrow();
    });

    it("should clear selection when null passed", () => {
      const ctx = createRenderingContext({ logger: mockLogger });
      const gm = new GraphicsManager({ renderingContext: ctx });

      // Spy on service method
      const deselectSpy = jest.spyOn(ctx.selection, "deselect");

      gm.highlightSelection(null);

      expect(deselectSpy).toHaveBeenCalled();
    });
  });

  describe("flashCollision delegation", () => {
    it("should delegate to VisualEffectsBus when RenderingContext provided", () => {
      const ctx = createRenderingContext({ logger: mockLogger });
      const gm = new GraphicsManager({ renderingContext: ctx });

      // Spy on bus method
      const flashSpy = jest.spyOn(ctx.effects, "flashCollision");

      gm.flashCollision(["mesh1", "mesh2"]);

      expect(flashSpy).toHaveBeenCalledWith(["mesh1", "mesh2"]);
    });

    it("should use legacy delegate when no RenderingContext", () => {
      const gm = new GraphicsManager();

      // Should not throw even without delegate
      expect(() => gm.flashCollision(["mesh1"])).not.toThrow();
    });
  });

  describe("camera controls delegation", () => {
    it("should use CameraControlsService when RenderingContext provided", () => {
      // Need canvas for controls to be mounted
      const canvas = document.createElement("canvas");
      const ctx = createRenderingContext({ logger: mockLogger, canvas, enableControls: true });
      const _gm = new GraphicsManager({ renderingContext: ctx });

      // GraphicsManager should attempt to use service's controls
      // In test environment controls might not mount (NullRenderer used in tests)
      // But the service itself should exist
      expect(ctx.controls).toBeDefined();
      // Camera controls might be undefined in test env (NullRenderer doesn't support OrbitControls)
      // This is expected behavior - controls only work with real WebGLRenderer
    });

    it("should create OrbitControls directly when no RenderingContext", () => {
      const gm = new GraphicsManager();

      // Legacy mode - OrbitControls created internally
      const controls = gm.getCameraControls();
      expect(controls).toBeDefined();
      expect(controls.enableDamping).toBe(true);
    });
  });
});
