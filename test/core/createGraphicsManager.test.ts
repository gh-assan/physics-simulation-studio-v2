/**
 * Tests for createGraphicsManager factory (Phase 3.B.3)
 *
 * Purpose: Verify factory creates GraphicsManager with RenderingContext
 */

import { createDefaultGraphicsManager, createGraphicsManagerWithServices } from "@core/createGraphicsManager";
import type { ILogger } from "@interfaces/ILogger";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";

// Mock logger
const createMockLogger = (): ILogger => ({
  setLevel: jest.fn(),
  getLevel: jest.fn<() => "info">(() => "info"),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
});

describe("createGraphicsManager Factory - Phase 3.B.3", () => {
  let _mockLogger: ILogger;

  beforeEach(() => {
    _mockLogger = createMockLogger();
  });

  describe("createDefaultGraphicsManager", () => {
    it("should create GraphicsManager instance", () => {
      const gm = createDefaultGraphicsManager();

      expect(gm).toBeDefined();
      expect(gm.getScene).toBeDefined();
      expect(gm.getCamera).toBeDefined();
      expect(gm.getRenderer).toBeDefined();
    });

    it("should create GraphicsManager that can manage physics objects", () => {
      const gm = createDefaultGraphicsManager();

      const mesh = gm.createPhysicsObject("test-obj", "cube", { x: 1, y: 2, z: 3 }, { width: 1, height: 1, depth: 1 });

      expect(mesh).toBeDefined();
      expect(mesh.position.x).toBe(1);
      expect(mesh.position.y).toBe(2);
      expect(mesh.position.z).toBe(3);
    });
  });

  describe("createGraphicsManagerWithServices (new)", () => {
    it("should create GraphicsManager with RenderingContext", () => {
      const mockLogger = createMockLogger();
      const gm = createGraphicsManagerWithServices(mockLogger);

      expect(gm).toBeDefined();
      expect(gm.getScene).toBeDefined();
      expect(gm.getCamera).toBeDefined();
      expect(gm.getRenderer).toBeDefined();
    });

    it("should manage physics objects via service layer", () => {
      const mockLogger = createMockLogger();
      const gm = createGraphicsManagerWithServices(mockLogger);

      // Create physics object should work via service layer
      const mesh = gm.createPhysicsObject("service-test", "sphere", { x: 5, y: 10, z: 15 }, { radius: 1 });

      expect(mesh).toBeDefined();
      expect(mesh.position.x).toBe(5);
      expect(mesh.position.y).toBe(10);
      expect(mesh.position.z).toBe(15);
    });

    it("should accept custom canvas parameter", () => {
      const mockLogger = createMockLogger();
      const canvas = document.createElement("canvas");

      // Should not throw when passing canvas
      expect(() => createGraphicsManagerWithServices(mockLogger, canvas)).not.toThrow();

      const gm = createGraphicsManagerWithServices(mockLogger, canvas);
      expect(gm).toBeDefined();
      expect(gm.getRenderer().domElement).toBeDefined();
    });
  });
});
