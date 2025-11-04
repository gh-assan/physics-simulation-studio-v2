/**
 * @file GeometryPoolManager.test.ts
 * @description Comprehensive tests for GeometryPoolManager - geometry pooling and reuse
 *
 * Test Coverage:
 * 1. Basic Acquire & Release
 * 2. Geometry Reuse (Pooling)
 * 3. Custom Factory Registration
 * 4. Pool Size Limits
 * 5. Auto-Disposal (Time-based)
 * 6. Pool Statistics
 * 7. Disposal & Cleanup
 * 8. Error Handling & Edge Cases
 *
 * Phase: 32 Task, Phase 2.B - RED Phase (TDD)
 */

import { GeometryPoolManager } from "@rendering/GeometryPoolManager";
import * as THREE from "three";
import { acquireGeometry, createCustomFactory, createDisposalSpies, createTestPoolManager, expectPoolStats } from "../helpers/renderers/geometryPoolHelpers";

describe("GeometryPoolManager", () => {
  let manager: GeometryPoolManager;

  beforeEach(() => {
    manager = new GeometryPoolManager();
  });

  afterEach(() => {
    manager.dispose();
  });

  // ================================
  // 1. Basic Acquire & Release
  // ================================
  describe("Basic Acquire & Release", () => {
    it("should acquire different geometry types", () => {
      expect(acquireGeometry(manager, "box")).toBeInstanceOf(THREE.BufferGeometry);
      expect(acquireGeometry(manager, "sphere")).toBeInstanceOf(THREE.BufferGeometry);
      expect(acquireGeometry(manager, "cylinder")).toBeInstanceOf(THREE.BufferGeometry);
    });

    it("should release geometry back to pool", () => {
      const geometry = acquireGeometry(manager, "box");
      expect(() => manager.release(geometry)).not.toThrow();
    });

    it("should track acquired and released geometries", () => {
      const geometry = acquireGeometry(manager, "box");
      expectPoolStats(manager, "box", { active: 1, pooled: 0 });

      manager.release(geometry);
      expectPoolStats(manager, "box", { active: 0, pooled: 1 });
    });
  });

  // ================================
  // 2. Geometry Reuse (Pooling)
  // ================================
  describe("Geometry Reuse (Pooling)", () => {
    it("should reuse geometry from pool instead of creating new", () => {
      const geometry1 = acquireGeometry(manager, "box");
      manager.release(geometry1);

      const geometry2 = acquireGeometry(manager, "box");

      expect(geometry2).toBe(geometry1);
    });

    it("should create new geometry when pool is empty", () => {
      const geometry1 = acquireGeometry(manager, "box");
      const geometry2 = acquireGeometry(manager, "box");

      expect(geometry2).not.toBe(geometry1);
    });

    it("should handle multiple geometry types independently", () => {
      const box = acquireGeometry(manager, "box");
      const sphere = acquireGeometry(manager, "sphere");

      manager.release(box);
      manager.release(sphere);

      expectPoolStats(manager, "box", { pooled: 1 });
      expectPoolStats(manager, "sphere", { pooled: 1 });
    });

    it("should reuse correct geometry type", () => {
      const box = acquireGeometry(manager, "box");
      const sphere = acquireGeometry(manager, "sphere");

      manager.release(box);
      manager.release(sphere);

      const reusedBox = acquireGeometry(manager, "box");

      expect(reusedBox).toBe(box);
      expect(reusedBox).not.toBe(sphere);
    });

    it("should handle LIFO (last-in-first-out) pooling", () => {
      const geom1 = acquireGeometry(manager, "box");
      const geom2 = acquireGeometry(manager, "box");

      manager.release(geom1);
      manager.release(geom2);

      const reused = acquireGeometry(manager, "box");

      expect(reused).toBe(geom2);
    });
  });

  // ================================
  // 3. Custom Factory Registration
  // ================================
  describe("Custom Factory Registration", () => {
    it("should register custom geometry factory", () => {
      const customFactory = createCustomFactory();

      manager.registerFactory("custom", customFactory);

      const geometry = manager.acquire("custom", { param: "value" });

      expect(customFactory).toHaveBeenCalledWith({ param: "value" });
      expect(geometry).toBeInstanceOf(THREE.BufferGeometry);
    });

    it("should throw on duplicate factory registration", () => {
      const factory = createCustomFactory();

      manager.registerFactory("duplicate", factory);

      expect(() => {
        manager.registerFactory("duplicate", factory);
      }).toThrow(/already registered/i);
    });

    it("should throw when acquiring non-existent geometry type", () => {
      expect(() => {
        manager.acquire("non-existent" as any, {});
      }).toThrow(/Unknown geometry type/i);
    });

    it("should allow custom factory to override built-in types", () => {
      const customBoxFactory = createCustomFactory(() => new THREE.BoxGeometry(2, 2, 2));

      manager.registerFactory("box", customBoxFactory, { override: true });

      manager.acquire("box", { width: 1, height: 1, depth: 1 });

      expect(customBoxFactory).toHaveBeenCalled();
    });

    it("should pass parameters to custom factory", () => {
      const factory = createCustomFactory((params: any) => {
        const geom = new THREE.BufferGeometry();
        (geom as any).customParam = params.customValue;
        return geom;
      });

      manager.registerFactory("custom", factory);

      const geometry = manager.acquire("custom", { customValue: 42 });

      expect(factory).toHaveBeenCalledWith({ customValue: 42 });
      expect((geometry as any).customParam).toBe(42);
    });
  });

  // ================================
  // 4. Pool Size Limits
  // ================================
  describe("Pool Size Limits", () => {
    it("should respect maxPoolSize option", () => {
      const managerWithLimit = createTestPoolManager({ maxPoolSize: 2 });

      const geoms = [acquireGeometry(managerWithLimit, "box"), acquireGeometry(managerWithLimit, "box"), acquireGeometry(managerWithLimit, "box")];

      geoms.forEach((g) => managerWithLimit.release(g));

      expectPoolStats(managerWithLimit, "box", { pooled: 2 });
      managerWithLimit.dispose();
    });

    it("should dispose geometry when pool is full", () => {
      const managerWithLimit = createTestPoolManager({ maxPoolSize: 1 });

      const geom1 = acquireGeometry(managerWithLimit, "box");
      const geom2 = acquireGeometry(managerWithLimit, "box");

      const [spy1, spy2] = createDisposalSpies(geom1, geom2);

      managerWithLimit.release(geom1);
      managerWithLimit.release(geom2);

      expect(spy2).toHaveBeenCalled();
      expect(spy1).not.toHaveBeenCalled();

      managerWithLimit.dispose();
    });

    it("should allow unlimited pool size by default", () => {
      const geometries = Array.from({ length: 100 }, () => acquireGeometry(manager, "box"));
      geometries.forEach((g) => manager.release(g));

      expectPoolStats(manager, "box", { pooled: 100 });
    });
  });

  // ================================
  // 5. Auto-Disposal (Time-based)
  // ================================
  describe("Auto-Disposal (Time-based)", () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("should auto-dispose geometries after threshold", () => {
      const managerWithAutoDispose = createTestPoolManager({
        autoDispose: true,
        disposeThresholdMs: 5000,
      });

      const geometry = acquireGeometry(managerWithAutoDispose, "box");
      const disposeSpy = jest.spyOn(geometry, "dispose");

      managerWithAutoDispose.release(geometry);
      expect(disposeSpy).not.toHaveBeenCalled();

      jest.advanceTimersByTime(6000);
      expect(disposeSpy).toHaveBeenCalled();

      managerWithAutoDispose.dispose();
    });

    it("should not auto-dispose if acquired before threshold", () => {
      const managerWithAutoDispose = createTestPoolManager({
        autoDispose: true,
        disposeThresholdMs: 5000,
      });

      const geometry = acquireGeometry(managerWithAutoDispose, "box");
      const disposeSpy = jest.spyOn(geometry, "dispose");

      managerWithAutoDispose.release(geometry);
      jest.advanceTimersByTime(3000);

      const reacquired = acquireGeometry(managerWithAutoDispose, "box");
      expect(reacquired).toBe(geometry);

      jest.advanceTimersByTime(3000);
      expect(disposeSpy).not.toHaveBeenCalled();

      managerWithAutoDispose.dispose();
    });

    it("should disable auto-disposal by default", () => {
      const geometry = acquireGeometry(manager, "box");
      const disposeSpy = jest.spyOn(geometry, "dispose");

      manager.release(geometry);
      jest.advanceTimersByTime(100000);

      expect(disposeSpy).not.toHaveBeenCalled();
    });
  });

  // ================================
  // 6. Pool Statistics
  // ================================
  describe("Pool Statistics", () => {
    it("should return empty stats initially", () => {
      const stats = manager.getPoolStats();

      expect(stats).toEqual({});
    });

    it("should track active and pooled counts", () => {
      const geom1 = acquireGeometry(manager, "box");
      const geom2 = acquireGeometry(manager, "box");

      expectPoolStats(manager, "box", { active: 2, pooled: 0 });

      manager.release(geom1);

      expectPoolStats(manager, "box", { active: 1, pooled: 1 });

      manager.release(geom2);

      expectPoolStats(manager, "box", { active: 0, pooled: 2 });
    });

    it("should track multiple geometry types", () => {
      acquireGeometry(manager, "box");
      acquireGeometry(manager, "sphere");
      acquireGeometry(manager, "cylinder");

      const stats = manager.getPoolStats();

      expect(stats.box.active).toBe(1);
      expect(stats.sphere.active).toBe(1);
      expect(stats.cylinder.active).toBe(1);
    });

    it("should not include custom types until first acquire", () => {
      manager.registerFactory("custom", createCustomFactory());

      let stats = manager.getPoolStats();
      expect(stats.custom).toBeUndefined();

      manager.acquire("custom", {});

      stats = manager.getPoolStats();
      expect(stats.custom).toBeDefined();
      expect(stats.custom.active).toBe(1);
    });

    it("should return accurate total counts", () => {
      const geoms = [];
      for (let i = 0; i < 5; i++) {
        geoms.push(acquireGeometry(manager, "box"));
      }

      for (let i = 0; i < 3; i++) {
        manager.release(geoms[i]);
      }

      expectPoolStats(manager, "box", { active: 2, pooled: 3 });
    });
  });

  // ================================
  // 7. Disposal & Cleanup
  // ================================
  describe("Disposal & Cleanup", () => {
    it("should dispose all geometries on manager dispose", () => {
      const geom1 = acquireGeometry(manager, "box");
      const geom2 = acquireGeometry(manager, "sphere");
      const [spy1, spy2] = createDisposalSpies(geom1, geom2);

      manager.dispose();

      expect(spy1).toHaveBeenCalled();
      expect(spy2).toHaveBeenCalled();
    });

    it("should dispose pooled geometries", () => {
      const geometry = acquireGeometry(manager, "box");
      manager.release(geometry);

      const disposeSpy = jest.spyOn(geometry, "dispose");
      manager.dispose();

      expect(disposeSpy).toHaveBeenCalled();
    });

    it("should clear all pools on dispose", () => {
      acquireGeometry(manager, "box");
      acquireGeometry(manager, "sphere");

      manager.dispose();

      const stats = manager.getPoolStats();
      expect(stats.box?.active || 0).toBe(0);
      expect(stats.box?.pooled || 0).toBe(0);
      expect(stats.sphere?.active || 0).toBe(0);
      expect(stats.sphere?.pooled || 0).toBe(0);
    });

    it("should be safe to call dispose multiple times", () => {
      acquireGeometry(manager, "box");
      expect(() => {
        manager.dispose();
        manager.dispose();
      }).not.toThrow();
    });

    it("should throw when using disposed manager", () => {
      const geometry = acquireGeometry(manager, "box");
      manager.dispose();

      expect(() => acquireGeometry(manager, "box")).toThrow(/disposed/i);
      expect(() => manager.release(geometry)).toThrow(/disposed/i);
    });

    it("should dispose all geometry types", () => {
      const geometries = [acquireGeometry(manager, "box"), acquireGeometry(manager, "sphere"), acquireGeometry(manager, "cylinder")];
      const spies = createDisposalSpies(...geometries);

      manager.dispose();

      spies.forEach((spy) => expect(spy).toHaveBeenCalled());
    });
  });

  // ================================
  // 8. Error Handling & Edge Cases
  // ================================
  describe("Error Handling & Edge Cases", () => {
    it("should handle null/undefined geometry parameters", () => {
      expect(() => manager.acquire("box", null as any)).not.toThrow();
      expect(() => manager.acquire("box", undefined as any)).not.toThrow();
    });

    it("should handle releasing null/undefined geometry gracefully", () => {
      expect(() => manager.release(null as any)).not.toThrow();
      expect(() => manager.release(undefined as any)).not.toThrow();
    });

    it("should handle releasing external or double-released geometry", () => {
      const externalGeometry = new THREE.BoxGeometry();
      expect(() => manager.release(externalGeometry)).not.toThrow();

      const geometry = acquireGeometry(manager, "box");
      manager.release(geometry);
      expect(() => manager.release(geometry)).not.toThrow();
    });

    it("should handle factory throwing error", () => {
      const errorFactory = createCustomFactory(() => {
        throw new Error("Factory failed");
      });

      manager.registerFactory("error", errorFactory);
      expect(() => manager.acquire("error", {})).toThrow(/Factory failed/i);
    });

    it("should validate configuration parameters", () => {
      expect(() => createTestPoolManager({ maxPoolSize: -1 })).toThrow(/maxPoolSize must be positive/i);
      expect(() => createTestPoolManager({ disposeThresholdMs: -1000 })).toThrow(/disposeThresholdMs must be positive/i);
    });

    it("should handle zero maxPoolSize (no pooling)", () => {
      const managerNoPool = createTestPoolManager({ maxPoolSize: 0 });

      const geometry = acquireGeometry(managerNoPool, "box");
      const disposeSpy = jest.spyOn(geometry, "dispose");

      managerNoPool.release(geometry);

      expect(disposeSpy).toHaveBeenCalled();
      expectPoolStats(managerNoPool, "box", { pooled: 0 });

      managerNoPool.dispose();
    });
  });
});
