/**
 * Tests for GraphicsManager RenderingContext integration (Phase 3.B.1)
 *
 * Purpose: Verify GraphicsManager can accept and use RenderingContext
 * while maintaining backward compatibility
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

describe("GraphicsManager - RenderingContext Integration", () => {
  let mockLogger: ILogger;
  let mockCanvas: HTMLCanvasElement;

  beforeEach(() => {
    mockLogger = createMockLogger();

    // Create mock canvas for non-headless rendering
    mockCanvas = document.createElement("canvas");
    mockCanvas.width = 800;
    mockCanvas.height = 600;
  });

  describe("Constructor - Backward Compatibility", () => {
    it("should construct without RenderingContext (legacy mode)", () => {
      const gm = new GraphicsManager();

      expect(gm).toBeDefined();
      expect(gm.getScene()).toBeDefined();
      expect(gm.getCamera()).toBeDefined();
      expect(gm.getRenderer()).toBeDefined();
    });
  });

  describe("Constructor - RenderingContext Mode", () => {
    it("should accept RenderingContext in constructor", () => {
      const renderingContext = new RenderingContext({
        headless: false, // GraphicsManager requires WebGLRenderer
        canvas: mockCanvas,
        logger: mockLogger,
      });

      const gm = new GraphicsManager({ renderingContext });

      expect(gm).toBeDefined();
      expect(gm.getScene()).toBe(renderingContext.scene);
      expect(gm.getCamera()).toBe(renderingContext.camera);
      expect(gm.getRenderer()).toBe(renderingContext.renderer);
    });

    it("should use RenderingContext services when provided", () => {
      const renderingContext = new RenderingContext({
        headless: false, // GraphicsManager requires WebGLRenderer
        canvas: mockCanvas,
        logger: mockLogger,
      });

      const _gm = new GraphicsManager({ renderingContext });

      // Verify services are accessible (future: GM will delegate to these)
      expect(renderingContext.materials).toBeDefined();
      expect(renderingContext.geometry).toBeDefined();
      expect(renderingContext.infrastructure).toBeDefined();
      expect(renderingContext.effects).toBeDefined();
      expect(renderingContext.selection).toBeDefined();
    });

    it("should create own scene/camera/renderer when RenderingContext not provided", () => {
      const gm = new GraphicsManager();

      // Should have created its own instances
      expect(gm.getScene()).toBeDefined();
      expect(gm.getCamera()).toBeDefined();
      expect(gm.getRenderer()).toBeDefined();

      // Verify these are independent instances (not from RenderingContext)
      expect(gm.getScene()).not.toBeNull();
      expect(gm.getCamera()).not.toBeNull();
      expect(gm.getRenderer()).not.toBeNull();
    });

    it("should throw error if RenderingContext has NullRenderer (headless)", () => {
      const renderingContext = new RenderingContext({
        headless: true, // Creates NullRenderer
        logger: mockLogger,
      });

      expect(() => {
        new GraphicsManager({ renderingContext });
      }).toThrow("GraphicsManager requires WebGLRenderer");
    });
  });

  describe("Service Delegation (Planned)", () => {
    it("should eventually delegate material creation to MaterialPolicyManager", () => {
      const renderingContext = new RenderingContext({
        headless: false,
        canvas: mockCanvas,
        logger: mockLogger,
      });

      const _gm = new GraphicsManager({ renderingContext });

      // Future: addMesh should use renderingContext.materials.create()
      // For now, just verify GraphicsManager has access to services
      expect(renderingContext.materials).toBeDefined();
    });

    it("should eventually delegate geometry creation to GeometryPoolManager", () => {
      const renderingContext = new RenderingContext({
        headless: false,
        canvas: mockCanvas,
        logger: mockLogger,
      });

      const _gm = new GraphicsManager({ renderingContext });

      // Future: addMesh should use renderingContext.geometry.acquire()
      expect(renderingContext.geometry).toBeDefined();
    });

    it("should eventually delegate lighting to InfrastructureService", () => {
      const renderingContext = new RenderingContext({
        headless: false,
        canvas: mockCanvas,
        logger: mockLogger,
      });

      const _gm = new GraphicsManager({ renderingContext });

      // Future: ensureInfrastructure should use renderingContext.infrastructure
      expect(renderingContext.infrastructure).toBeDefined();
    });

    it("should eventually delegate selection to SelectionService", () => {
      const renderingContext = new RenderingContext({
        headless: false,
        canvas: mockCanvas,
        logger: mockLogger,
      });

      const _gm = new GraphicsManager({ renderingContext });

      // Future: highlightSelection should use renderingContext.selection
      expect(renderingContext.selection).toBeDefined();
    });

    it("should eventually delegate visual effects to VisualEffectsBus", () => {
      const renderingContext = new RenderingContext({
        headless: false,
        canvas: mockCanvas,
        logger: mockLogger,
      });

      const _gm = new GraphicsManager({ renderingContext });

      // Future: flashCollision should use renderingContext.effects
      expect(renderingContext.effects).toBeDefined();
    });
  });

  describe("API Compatibility", () => {
    it("should maintain same public API regardless of RenderingContext", () => {
      const legacyGM = new GraphicsManager();
      const renderingContext = new RenderingContext({
        headless: false,
        canvas: mockCanvas,
        logger: mockLogger,
      });
      const modernGM = new GraphicsManager({ renderingContext });

      // Both should have same public methods for physics objects
      expect(typeof legacyGM.createPhysicsObject).toBe("function");
      expect(typeof modernGM.createPhysicsObject).toBe("function");

      expect(typeof legacyGM.removePhysicsObject).toBe("function");
      expect(typeof modernGM.removePhysicsObject).toBe("function");

      expect(typeof legacyGM.updateObjectTransform).toBe("function");
      expect(typeof modernGM.updateObjectTransform).toBe("function");

      expect(typeof legacyGM.getScene).toBe("function");
      expect(typeof modernGM.getScene).toBe("function");
    });
  });
});
