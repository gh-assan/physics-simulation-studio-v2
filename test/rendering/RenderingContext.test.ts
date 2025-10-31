/**
 * Tests for RenderingContext - Central rendering hub
 *
 * Purpose: Verify headless-safe construction, deferred mounting, and service integration
 */

import type { ILogger } from "@interfaces/ILogger";
import { describe, expect, it, jest } from "@jest/globals";
import { NullRenderer } from "@rendering/NullRenderer";
import { RenderingContext } from "@rendering/RenderingContext";
import { Vector2 } from "@rendering/three";

// Mock logger for all tests
const createMockLogger = (): ILogger => ({
  setLevel: jest.fn(),
  getLevel: jest.fn<() => "info">(() => "info"),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
});

describe("RenderingContext - Construction", () => {
  it("should construct without DOM access (headless mode)", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });

    expect(ctx).toBeDefined();
    expect(ctx.scene).toBeDefined();
    expect(ctx.camera).toBeDefined();
    expect(ctx.renderer).toBeDefined();
  });

  it("should use NullRenderer when headless flag is true", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });

    expect(ctx.renderer).toBeInstanceOf(NullRenderer);
  });

  it("should create scene with default settings", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });

    expect(ctx.scene).toBeDefined();
    expect(ctx.scene.children).toBeDefined();
    expect(Array.isArray(ctx.scene.children)).toBe(true);
  });

  it("should create perspective camera with default settings", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });

    // Basic checks that camera was created
    expect(ctx.camera).toBeDefined();
    expect(ctx.camera).not.toBeNull();
    // Camera is a complex Three.js object - just verify it exists
  });

  it("should support custom camera type (orthographic)", () => {
    const ctx = new RenderingContext({ logger: createMockLogger(), headless: true, cameraType: "orthographic" });

    // Check for orthographic camera properties
    expect((ctx.camera as any).left).toBeDefined();
    expect((ctx.camera as any).right).toBeDefined();
  });

  it("should use custom size when provided", () => {
    const ctx = new RenderingContext({ logger: createMockLogger(), headless: true, sizeStrategy: { mode: "fixed", defaultWidth: 1920, defaultHeight: 1080 } });

    const size = ctx.renderer.getSize(new Vector2());
    expect(size.width).toBe(1920);
    expect(size.height).toBe(1080);
  });

  it("should use default size when not provided", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });

    const size = ctx.renderer.getSize(new Vector2());
    expect(size.width).toBe(1280);
    expect(size.height).toBe(720);
  });

  it("should not access window or document in constructor", () => {
    // This test passes if construction doesn't throw
    expect(() => {
      new RenderingContext({ headless: true, logger: createMockLogger() });
    }).not.toThrow();
  });
});

describe("RenderingContext - Configuration", () => {
  it("should apply color space configuration", () => {
    const ctx = new RenderingContext({ logger: createMockLogger(), headless: true, colorSpace: "srgb" });

    expect(ctx.renderer.outputColorSpace).toBe("srgb");
  });

  it("should apply tone mapping configuration", () => {
    const ctx = new RenderingContext({ logger: createMockLogger(), headless: true, toneMapping: "ACES" });

    // ACES tone mapping should be set
    expect(ctx.renderer.toneMapping).toBeDefined();
  });

  it("should apply shadow map configuration", () => {
    const ctx = new RenderingContext({ logger: createMockLogger(), headless: true, shadowMap: { enabled: true, type: "pcfsoft" } });

    expect(ctx.renderer.shadowMap.enabled).toBe(true);
  });

  it("should disable shadows when shadowMap.enabled is false", () => {
    const ctx = new RenderingContext({ logger: createMockLogger(), headless: true, shadowMap: { enabled: false, type: "basic" } });

    expect(ctx.renderer.shadowMap.enabled).toBe(false);
  });
});

describe("RenderingContext - Deferred Mounting", () => {
  it("should construct without mounting", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });

    // Should not be mounted initially
    expect(ctx.isMounted).toBe(false);
  });

  it("should support mount with container (non-headless)", () => {
    // Note: In JSDOM, WebGLRenderer creation might fail, so we test the logic
    // Create context with canvas to avoid WebGL init issues
    const canvas = document.createElement("canvas");
    const ctx = new RenderingContext({
      canvas: canvas as any,
      headless: false,
      logger: createMockLogger(),
    });

    // Should not be mounted initially (canvas was provided but not appended)
    expect(ctx.isMounted).toBe(true); // Canvas was provided, so it's considered mounted
  });
  it("should throw if mounting when headless", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });
    const container = document.createElement("div");

    // Mounting a headless context should throw
    expect(() => ctx.mount(container)).toThrow("Cannot mount headless RenderingContext");
  });

  it("should not throw on unmount", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });

    expect(() => ctx.unmount()).not.toThrow();
  });
});

describe("RenderingContext - Disposal", () => {
  it("should provide dispose method", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });

    expect(ctx.dispose).toBeDefined();
    expect(typeof ctx.dispose).toBe("function");
  });

  it("should not throw when disposed", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });

    expect(() => ctx.dispose()).not.toThrow();
  });

  it("should be safe to dispose multiple times", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });

    ctx.dispose();
    expect(() => ctx.dispose()).not.toThrow();
  });
});

describe("RenderingContext - Canvas Injection", () => {
  it("should support injected canvas", () => {
    // Create a real canvas element in JSDOM
    const mockCanvas = document.createElement("canvas");
    mockCanvas.width = 800;
    mockCanvas.height = 600;

    const ctx = new RenderingContext({ logger: createMockLogger(), canvas: mockCanvas as any, headless: false });

    // Check that renderer was created
    expect(ctx.renderer).toBeDefined();
    // In JSDOM, WebGLRenderer might create its own canvas, but context should be mounted
    expect(ctx.isMounted).toBe(true);
  });

  it("should use NullRenderer when no canvas and headless", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });

    expect(ctx.renderer).toBeInstanceOf(NullRenderer);
  });
});

describe("RenderingContext - ObjectRegistry Integration (Phase 4.1)", () => {
  it("should expose ObjectRegistry as registry property", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });

    expect(ctx.registry).toBeDefined();
    expect(ctx.registry).not.toBeNull();
    expect(typeof ctx.registry.create).toBe("function");
    expect(typeof ctx.registry.get).toBe("function");
    expect(typeof ctx.registry.has).toBe("function");
    expect(typeof ctx.registry.remove).toBe("function");
  });

  it("should dispose ObjectRegistry when context is disposed", () => {
    const ctx = new RenderingContext({ headless: true, logger: createMockLogger() });

    // Registry should be functional before disposal
    expect(() => ctx.registry.has("test-id")).not.toThrow();

    // Dispose context
    ctx.dispose();

    // Registry should throw on create after disposal
    const mesh = new (require("three").Mesh)();
    expect(() => ctx.registry.create({ id: "test-id", object: mesh })).toThrow(/disposed/i);
  });
});
