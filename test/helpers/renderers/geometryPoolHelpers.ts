/**
 * @file geometryPoolHelpers.ts
 * @description Test helpers for GeometryPoolManager tests
 */

import type { GeometryPoolManager } from "@rendering/GeometryPoolManager";
import type { GeometryPoolOptions } from "@rendering/GeometryPoolTypes";
import * as THREE from "three";

/**
 * Acquire a geometry from the pool with common parameters
 */
export function acquireGeometry(manager: GeometryPoolManager, type: "box" | "sphere" | "cylinder", params?: Record<string, any>): THREE.BufferGeometry {
  const defaultParams = {
    box: { width: 1, height: 1, depth: 1 },
    sphere: { radius: 0.5 },
    cylinder: { radius: 0.5, height: 2 },
  };

  return manager.acquire(type, params || defaultParams[type]);
}

/**
 * Expect pool statistics to match expected values
 */
export function expectPoolStats(manager: GeometryPoolManager, type: string, expected: { active?: number; pooled?: number }): void {
  const stats = manager.getPoolStats();

  if (expected.active !== undefined) {
    expect(stats[type]?.active || 0).toBe(expected.active);
  }

  if (expected.pooled !== undefined) {
    expect(stats[type]?.pooled || 0).toBe(expected.pooled);
  }
}

/**
 * Create a geometry pool manager with common test configurations
 */
export function createTestPoolManager(options?: GeometryPoolOptions): GeometryPoolManager {
  const { GeometryPoolManager: PoolManager } = require("@rendering/GeometryPoolManager");
  return new PoolManager(options);
}

/**
 * Expect that multiple geometries have been disposed
 */
export function expectGeometriesDisposed(...geometries: THREE.BufferGeometry[]): void {
  for (const geometry of geometries) {
    const spy = jest.spyOn(geometry, "dispose");
    expect(spy).toHaveBeenCalled();
  }
}

/**
 * Create disposal spies for multiple geometries
 */
export function createDisposalSpies(...geometries: THREE.BufferGeometry[]): jest.SpyInstance[] {
  return geometries.map((g) => jest.spyOn(g, "dispose"));
} /**
 * Create a custom factory for testing
 */
export function createCustomFactory(customLogic?: (params: any) => THREE.BufferGeometry) {
  return jest.fn((params: any) => {
    if (customLogic) {
      return customLogic(params);
    }
    return new THREE.BufferGeometry();
  });
}
