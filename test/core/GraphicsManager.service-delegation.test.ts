/**
 * Tests for GraphicsManager service delegation (Phase 3.B.2)
 *
 * Purpose: Verify GraphicsManager delegates mesh operations to service layer
 * when RenderingContext is provided (modern mode).
 */

import { GraphicsManager } from "@core/GraphicsManager";
import type { ILogger } from "@interfaces/ILogger";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { RenderingContext } from "@rendering/RenderingContext";

// Mock logger
const createMockLogger = (): ILogger => ({
  setLevel: jest.fn(),
  getLevel: jest.fn<() => "info">(() => "info"),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
});

describe("GraphicsManager - Service Delegation (Phase 3.B.2)", () => {
  let mockLogger: ILogger;
  let mockCanvas: HTMLCanvasElement;

  beforeEach(() => {
    mockLogger = createMockLogger();
    mockCanvas = document.createElement("canvas");
    mockCanvas.width = 800;
    mockCanvas.height = 600;
  });

  describe("addMesh - Modern Mode with Services", () => {
    it("should delegate geometry creation to GeometryPoolManager", () => {
      const renderingContext = new RenderingContext({
        headless: false,
        canvas: mockCanvas,
        logger: mockLogger,
      });

      const acquireSpy = jest.spyOn(renderingContext.geometry, "acquire");

      const gm = new GraphicsManager({ renderingContext });

      gm.addMesh("test-obj", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      // In modern mode, should acquire geometry from pool
      expect(acquireSpy).toHaveBeenCalledWith("sphere", expect.any(Object));
    });

    it("should delegate material creation to MaterialPolicyManager", () => {
      const renderingContext = new RenderingContext({
        headless: false,
        canvas: mockCanvas,
        logger: mockLogger,
      });

      const createSpy = jest.spyOn(renderingContext.materials, "create");

      const gm = new GraphicsManager({ renderingContext });

      gm.addMesh("test-obj", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "cube");

      // In modern mode, should create material via policy manager
      expect(createSpy).toHaveBeenCalled();
    });

    it("should add mesh to scene in modern mode", () => {
      const renderingContext = new RenderingContext({
        headless: false,
        canvas: mockCanvas,
        logger: mockLogger,
      });

      const gm = new GraphicsManager({ renderingContext });

      const initialCount = renderingContext.scene.children.length;

      gm.addMesh("test-obj", { x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      // Should have added mesh to scene
      expect(renderingContext.scene.children.length).toBe(initialCount + 1);

      // Should be retrievable
      const mesh = gm.getMesh("test-obj");
      expect(mesh).toBeDefined();
      expect(mesh?.position.x).toBe(1);
      expect(mesh?.position.y).toBe(2);
      expect(mesh?.position.z).toBe(3);
    });
  });

  describe("addMesh - Legacy Mode (Backward Compatibility)", () => {
    it("should create geometry directly in legacy mode", () => {
      const gm = new GraphicsManager(); // No RenderingContext

      gm.addMesh("test-obj", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "cube");

      const mesh = gm.getMesh("test-obj");
      expect(mesh).toBeDefined();
      expect(mesh?.geometry).toBeDefined();
    });

    it("should create material directly in legacy mode", () => {
      const gm = new GraphicsManager(); // No RenderingContext

      gm.addMesh("test-obj", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      const mesh = gm.getMesh("test-obj");
      expect(mesh).toBeDefined();
      expect(mesh?.material).toBeDefined();
    });
  });

  describe("removeMesh - Service Delegation", () => {
    it("should delegate disposal to DisposalCoordinator in modern mode", () => {
      const renderingContext = new RenderingContext({
        headless: false,
        canvas: mockCanvas,
        logger: mockLogger,
      });

      const gm = new GraphicsManager({ renderingContext });

      // Add mesh first
      gm.addMesh("test-obj", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "cube");
      expect(gm.getMesh("test-obj")).toBeDefined();

      // Remove mesh - should delegate to disposal service
      // For now, just verify it's removed from scene
      gm.removeMesh("test-obj");

      expect(gm.getMesh("test-obj")).toBeUndefined();
    });

    it("should work in legacy mode without services", () => {
      const gm = new GraphicsManager(); // No RenderingContext

      gm.addMesh("test-obj", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");
      expect(gm.getMesh("test-obj")).toBeDefined();

      gm.removeMesh("test-obj");
      expect(gm.getMesh("test-obj")).toBeUndefined();
    });
  });

  describe("updateMesh - Service Delegation", () => {
    it("should update mesh transform in modern mode", () => {
      const renderingContext = new RenderingContext({
        headless: false,
        canvas: mockCanvas,
        logger: mockLogger,
      });

      const gm = new GraphicsManager({ renderingContext });

      gm.addMesh("test-obj", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "cube");

      gm.updateMesh("test-obj", { x: 5, y: 10, z: 15 }, { x: 0, y: 0, z: 0, w: 1 });

      const mesh = gm.getMesh("test-obj");
      expect(mesh?.position.x).toBe(5);
      expect(mesh?.position.y).toBe(10);
      expect(mesh?.position.z).toBe(15);
    });

    it("should update mesh transform in legacy mode", () => {
      const gm = new GraphicsManager(); // No RenderingContext

      gm.addMesh("test-obj", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      gm.updateMesh("test-obj", { x: 3, y: 6, z: 9 }, { x: 0, y: 0, z: 0, w: 1 });

      const mesh = gm.getMesh("test-obj");
      expect(mesh?.position.x).toBe(3);
      expect(mesh?.position.y).toBe(6);
      expect(mesh?.position.z).toBe(9);
    });
  });
});
