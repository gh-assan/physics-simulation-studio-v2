/**
 * @file renderingContextHelpers.ts
 * @description Test helpers for RenderingContext tests
 */

import type { ILogger } from "@interfaces/ILogger";
import { RenderingContext } from "@rendering/RenderingContext";
import type { RenderingContextOptions } from "@rendering/RenderingContextOptions";

/**
 * Create a mock logger for testing
 */
export function createMockLogger(): ILogger {
  return {
    setLevel: jest.fn(),
    getLevel: jest.fn(() => "info"),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };
}

/**
 * Create a test rendering context with common defaults
 */
export function createTestContext(options: Partial<RenderingContextOptions> = {}): RenderingContext {
  const defaults: RenderingContextOptions = {
    headless: true,
    logger: createMockLogger(),
  };

  return new RenderingContext({ ...defaults, ...options });
}

/**
 * Expect all 8 Phase 2 services to be initialized
 */
export function expectAllServicesInitialized(ctx: RenderingContext): void {
  expect(ctx.materials).toBeDefined();
  expect(ctx.geometry).toBeDefined();
  expect(ctx.instancing).toBeDefined();
  expect(ctx.infrastructure).toBeDefined();
  expect(ctx.effects).toBeDefined();
  expect(ctx.selection).toBeDefined();
  expect(ctx.controls).toBeDefined();
  expect(ctx.disposal).toBeDefined();
}

/**
 * Expect core THREE.js properties to exist
 */
export function expectCorePropertiesExist(ctx: RenderingContext): void {
  expect(ctx.scene).toBeDefined();
  expect(ctx.camera).toBeDefined();
  expect(ctx.renderer).toBeDefined();
}

/**
 * Create a test canvas element
 */
export function createTestCanvas(): HTMLCanvasElement {
  return document.createElement("canvas");
}

/**
 * Create a test container element
 */
export function createTestContainer(): HTMLDivElement {
  return document.createElement("div");
}
