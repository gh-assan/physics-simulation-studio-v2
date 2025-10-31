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
import type { GeometryPoolOptions } from "@rendering/GeometryPoolTypes";
import * as THREE from "three";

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
    it("should acquire box geometry", () => {
      const geometry = manager.acquire("box", { width: 1, height: 1, depth: 1 });

      expect(geometry).toBeInstanceOf(THREE.BufferGeometry);
      expect(geometry).not.toBeNull();
    });

    it("should acquire sphere geometry", () => {
      const geometry = manager.acquire("sphere", { radius: 0.5 });

      expect(geometry).toBeInstanceOf(THREE.BufferGeometry);
      expect(geometry).not.toBeNull();
    });

    it("should acquire cylinder geometry", () => {
      const geometry = manager.acquire("cylinder", { radius: 0.5, height: 2 });

      expect(geometry).toBeInstanceOf(THREE.BufferGeometry);
      expect(geometry).not.toBeNull();
    });

    it("should release geometry back to pool", () => {
      const geometry = manager.acquire("box", { width: 1, height: 1, depth: 1 });

      expect(() => {
        manager.release(geometry);
      }).not.toThrow();
    });

    it("should track acquired geometries as active", () => {
      manager.acquire("box", { width: 1, height: 1, depth: 1 });

      const stats = manager.getPoolStats();
      expect(stats.box.active).toBe(1);
      expect(stats.box.pooled).toBe(0);
    });

    it("should track released geometries as pooled", () => {
      const geometry = manager.acquire("box", { width: 1, height: 1, depth: 1 });
      manager.release(geometry);

      const stats = manager.getPoolStats();
      expect(stats.box.active).toBe(0);
      expect(stats.box.pooled).toBe(1);
    });
  });

  // ================================
  // 2. Geometry Reuse (Pooling)
  // ================================
  describe("Geometry Reuse (Pooling)", () => {
    it("should reuse geometry from pool instead of creating new", () => {
      const geometry1 = manager.acquire("box", { width: 1, height: 1, depth: 1 });
      manager.release(geometry1);

      const geometry2 = manager.acquire("box", { width: 1, height: 1, depth: 1 });

      // Should be the same instance (reused from pool)
      expect(geometry2).toBe(geometry1);
    });

    it("should create new geometry when pool is empty", () => {
      const geometry1 = manager.acquire("box", { width: 1, height: 1, depth: 1 });
      const geometry2 = manager.acquire("box", { width: 1, height: 1, depth: 1 });

      // Different instances (pool was empty)
      expect(geometry2).not.toBe(geometry1);
    });

    it("should handle multiple geometry types independently", () => {
      const box = manager.acquire("box", { width: 1, height: 1, depth: 1 });
      const sphere = manager.acquire("sphere", { radius: 0.5 });

      manager.release(box);
      manager.release(sphere);

      const stats = manager.getPoolStats();
      expect(stats.box.pooled).toBe(1);
      expect(stats.sphere.pooled).toBe(1);
    });

    it("should reuse correct geometry type", () => {
      const box = manager.acquire("box", { width: 1, height: 1, depth: 1 });
      const sphere = manager.acquire("sphere", { radius: 0.5 });

      manager.release(box);
      manager.release(sphere);

      const reusedBox = manager.acquire("box", { width: 1, height: 1, depth: 1 });

      expect(reusedBox).toBe(box);
      expect(reusedBox).not.toBe(sphere);
    });

    it("should handle LIFO (last-in-first-out) pooling", () => {
      const geom1 = manager.acquire("box", { width: 1, height: 1, depth: 1 });
      const geom2 = manager.acquire("box", { width: 1, height: 1, depth: 1 });

      manager.release(geom1);
      manager.release(geom2);

      const reused = manager.acquire("box", { width: 1, height: 1, depth: 1 });

      // Should get the last released (geom2)
      expect(reused).toBe(geom2);
    });
  });

  // ================================
  // 3. Custom Factory Registration
  // ================================
  describe("Custom Factory Registration", () => {
    it("should register custom geometry factory", () => {
      const customFactory = jest.fn(() => new THREE.BufferGeometry());

      manager.registerFactory("custom", customFactory);

      const geometry = manager.acquire("custom", { param: "value" });

      expect(customFactory).toHaveBeenCalledWith({ param: "value" });
      expect(geometry).toBeInstanceOf(THREE.BufferGeometry);
    });

    it("should throw on duplicate factory registration", () => {
      const factory = () => new THREE.BufferGeometry();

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
      const customBoxFactory = jest.fn(() => {
        const geom = new THREE.BoxGeometry(2, 2, 2);
        return geom;
      });

      // Override box factory
      manager.registerFactory("box", customBoxFactory, { override: true });

      manager.acquire("box", { width: 1, height: 1, depth: 1 });

      expect(customBoxFactory).toHaveBeenCalled();
    });

    it("should pass parameters to custom factory", () => {
      const factory = jest.fn((params: any) => {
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
      const managerWithLimit = new GeometryPoolManager({ maxPoolSize: 2 });

      const geom1 = managerWithLimit.acquire("box", { width: 1, height: 1, depth: 1 });
      const geom2 = managerWithLimit.acquire("box", { width: 1, height: 1, depth: 1 });
      const geom3 = managerWithLimit.acquire("box", { width: 1, height: 1, depth: 1 });

      managerWithLimit.release(geom1);
      managerWithLimit.release(geom2);
      managerWithLimit.release(geom3);

      const stats = managerWithLimit.getPoolStats();

      // Only 2 should be pooled (maxPoolSize = 2), third should be disposed
      expect(stats.box.pooled).toBe(2);

      managerWithLimit.dispose();
    });

    it("should dispose geometry when pool is full", () => {
      const managerWithLimit = new GeometryPoolManager({ maxPoolSize: 1 });

      const geom1 = managerWithLimit.acquire("box", { width: 1, height: 1, depth: 1 });
      const geom2 = managerWithLimit.acquire("box", { width: 1, height: 1, depth: 1 });

      const disposeSpy1 = jest.spyOn(geom1, "dispose");
      const disposeSpy2 = jest.spyOn(geom2, "dispose");

      managerWithLimit.release(geom1);
      managerWithLimit.release(geom2);

      // geom2 should be disposed (pool full)
      expect(disposeSpy2).toHaveBeenCalled();
      expect(disposeSpy1).not.toHaveBeenCalled();

      managerWithLimit.dispose();
    });

    it("should allow unlimited pool size by default", () => {
      const geometries: THREE.BufferGeometry[] = [];

      for (let i = 0; i < 100; i++) {
        const geom = manager.acquire("box", { width: 1, height: 1, depth: 1 });
        geometries.push(geom);
      }

      for (const geom of geometries) {
        manager.release(geom);
      }

      const stats = manager.getPoolStats();
      expect(stats.box.pooled).toBe(100);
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
      const managerWithAutoDispose = new GeometryPoolManager({
        autoDispose: true,
        disposeThresholdMs: 5000,
      });

      const geometry = managerWithAutoDispose.acquire("box", { width: 1, height: 1, depth: 1 });
      const disposeSpy = jest.spyOn(geometry, "dispose");

      managerWithAutoDispose.release(geometry);

      // Not disposed immediately
      expect(disposeSpy).not.toHaveBeenCalled();

      // Fast-forward past threshold
      jest.advanceTimersByTime(6000);

      // Should be disposed now
      expect(disposeSpy).toHaveBeenCalled();

      managerWithAutoDispose.dispose();
    });

    it("should not auto-dispose if acquired before threshold", () => {
      const managerWithAutoDispose = new GeometryPoolManager({
        autoDispose: true,
        disposeThresholdMs: 5000,
      });

      const geometry = managerWithAutoDispose.acquire("box", { width: 1, height: 1, depth: 1 });
      const disposeSpy = jest.spyOn(geometry, "dispose");

      managerWithAutoDispose.release(geometry);

      // Fast-forward partway
      jest.advanceTimersByTime(3000);

      // Re-acquire before threshold
      const reacquired = managerWithAutoDispose.acquire("box", { width: 1, height: 1, depth: 1 });
      expect(reacquired).toBe(geometry);

      // Fast-forward past original threshold
      jest.advanceTimersByTime(3000);

      // Should NOT be disposed (was reacquired)
      expect(disposeSpy).not.toHaveBeenCalled();

      managerWithAutoDispose.dispose();
    });

    it("should disable auto-disposal by default", () => {
      const geometry = manager.acquire("box", { width: 1, height: 1, depth: 1 });
      const disposeSpy = jest.spyOn(geometry, "dispose");

      manager.release(geometry);

      // Fast-forward long time
      jest.advanceTimersByTime(100000);

      // Should NOT be disposed (autoDispose not enabled)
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
      const geom1 = manager.acquire("box", { width: 1, height: 1, depth: 1 });
      const geom2 = manager.acquire("box", { width: 1, height: 1, depth: 1 });

      let stats = manager.getPoolStats();
      expect(stats.box.active).toBe(2);
      expect(stats.box.pooled).toBe(0);

      manager.release(geom1);

      stats = manager.getPoolStats();
      expect(stats.box.active).toBe(1);
      expect(stats.box.pooled).toBe(1);

      manager.release(geom2);

      stats = manager.getPoolStats();
      expect(stats.box.active).toBe(0);
      expect(stats.box.pooled).toBe(2);
    });

    it("should track multiple geometry types", () => {
      manager.acquire("box", { width: 1, height: 1, depth: 1 });
      manager.acquire("sphere", { radius: 0.5 });
      manager.acquire("cylinder", { radius: 0.5, height: 2 });

      const stats = manager.getPoolStats();

      expect(stats.box.active).toBe(1);
      expect(stats.sphere.active).toBe(1);
      expect(stats.cylinder.active).toBe(1);
    });

    it("should not include custom types until first acquire", () => {
      manager.registerFactory("custom", () => new THREE.BufferGeometry());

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
        geoms.push(manager.acquire("box", { width: 1, height: 1, depth: 1 }));
      }

      for (let i = 0; i < 3; i++) {
        manager.release(geoms[i]);
      }

      const stats = manager.getPoolStats();
      expect(stats.box.active).toBe(2);
      expect(stats.box.pooled).toBe(3);
    });
  });

  // ================================
  // 7. Disposal & Cleanup
  // ================================
  describe("Disposal & Cleanup", () => {
    it("should dispose all geometries on manager dispose", () => {
      const geom1 = manager.acquire("box", { width: 1, height: 1, depth: 1 });
      const geom2 = manager.acquire("sphere", { radius: 0.5 });

      const disposeSpy1 = jest.spyOn(geom1, "dispose");
      const disposeSpy2 = jest.spyOn(geom2, "dispose");

      manager.dispose();

      expect(disposeSpy1).toHaveBeenCalled();
      expect(disposeSpy2).toHaveBeenCalled();
    });

    it("should dispose pooled geometries", () => {
      const geometry = manager.acquire("box", { width: 1, height: 1, depth: 1 });
      manager.release(geometry);

      const disposeSpy = jest.spyOn(geometry, "dispose");

      manager.dispose();

      expect(disposeSpy).toHaveBeenCalled();
    });

    it("should clear all pools on dispose", () => {
      manager.acquire("box", { width: 1, height: 1, depth: 1 });
      manager.acquire("sphere", { radius: 0.5 });

      manager.dispose();

      const stats = manager.getPoolStats();
      expect(stats.box?.active || 0).toBe(0);
      expect(stats.box?.pooled || 0).toBe(0);
      expect(stats.sphere?.active || 0).toBe(0);
      expect(stats.sphere?.pooled || 0).toBe(0);
    });

    it("should be safe to call dispose multiple times", () => {
      manager.acquire("box", { width: 1, height: 1, depth: 1 });

      expect(() => {
        manager.dispose();
        manager.dispose();
      }).not.toThrow();
    });

    it("should throw when acquiring after disposal", () => {
      manager.dispose();

      expect(() => {
        manager.acquire("box", { width: 1, height: 1, depth: 1 });
      }).toThrow(/disposed/i);
    });

    it("should throw when releasing after disposal", () => {
      const geometry = manager.acquire("box", { width: 1, height: 1, depth: 1 });
      manager.dispose();

      expect(() => {
        manager.release(geometry);
      }).toThrow(/disposed/i);
    });

    it("should dispose all geometry types", () => {
      const box = manager.acquire("box", { width: 1, height: 1, depth: 1 });
      const sphere = manager.acquire("sphere", { radius: 0.5 });
      const cylinder = manager.acquire("cylinder", { radius: 0.5, height: 2 });

      const spies = [jest.spyOn(box, "dispose"), jest.spyOn(sphere, "dispose"), jest.spyOn(cylinder, "dispose")];

      manager.dispose();

      for (const spy of spies) {
        expect(spy).toHaveBeenCalled();
      }
    });
  });

  // ================================
  // 8. Error Handling & Edge Cases
  // ================================
  describe("Error Handling & Edge Cases", () => {
    it("should handle null geometry parameters", () => {
      expect(() => {
        manager.acquire("box", null as any);
      }).not.toThrow();
    });

    it("should handle undefined geometry parameters", () => {
      expect(() => {
        manager.acquire("box", undefined as any);
      }).not.toThrow();
    });

    it("should handle releasing null geometry gracefully", () => {
      expect(() => {
        manager.release(null as any);
      }).not.toThrow();
    });

    it("should handle releasing undefined geometry gracefully", () => {
      expect(() => {
        manager.release(undefined as any);
      }).not.toThrow();
    });

    it("should handle releasing geometry not from pool", () => {
      const externalGeometry = new THREE.BoxGeometry();

      expect(() => {
        manager.release(externalGeometry);
      }).not.toThrow();
    });

    it("should handle double release gracefully", () => {
      const geometry = manager.acquire("box", { width: 1, height: 1, depth: 1 });

      manager.release(geometry);

      expect(() => {
        manager.release(geometry);
      }).not.toThrow();
    });

    it("should handle factory throwing error", () => {
      const errorFactory = () => {
        throw new Error("Factory failed");
      };

      manager.registerFactory("error", errorFactory);

      expect(() => {
        manager.acquire("error", {});
      }).toThrow(/Factory failed/i);
    });

    it("should handle negative maxPoolSize", () => {
      expect(() => {
        new GeometryPoolManager({ maxPoolSize: -1 });
      }).toThrow(/maxPoolSize must be positive/i);
    });

    it("should handle zero maxPoolSize (no pooling)", () => {
      const managerNoPool = new GeometryPoolManager({ maxPoolSize: 0 });

      const geometry = managerNoPool.acquire("box", { width: 1, height: 1, depth: 1 });
      const disposeSpy = jest.spyOn(geometry, "dispose");

      managerNoPool.release(geometry);

      // Should dispose immediately (no pooling)
      expect(disposeSpy).toHaveBeenCalled();

      const stats = managerNoPool.getPoolStats();
      expect(stats.box.pooled).toBe(0);

      managerNoPool.dispose();
    });

    it("should handle negative disposeThresholdMs", () => {
      expect(() => {
        new GeometryPoolManager({ disposeThresholdMs: -1000 });
      }).toThrow(/disposeThresholdMs must be positive/i);
    });
  });
});
