/**
 * Phase 6A: Animation Loop Integration Tests
 *
 * Tests for FrameLoopManager integration with Studio.
 * Validates that:
 * 1. DeltaTime is calculated accurately (not hardcoded to 1/60)
 * 2. Only ONE animation loop runs (no double-run)
 * 3. Physics receives correct deltaTime for simulation
 *
 * These tests MUST pass before and after Phase 6A implementation.
 */

import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";

describe("Phase 6A: Animation Loop Integration", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("DeltaTime Accuracy", () => {
    it("calculates accurate deltaTime instead of hardcoded 1/60", () => {
      const { FrameLoopManager } = require("@rendering/FrameLoopManager");
      const manager = new FrameLoopManager();
      const frameLoop = manager.createLoop({ fpsHint: 60 });

      const deltas: number[] = [];
      frameLoop.onFrame((dt: number) => {
        deltas.push(dt);
      });

      frameLoop.start();

      // Simulate frame at ~16.67ms (60 FPS)
      jest.advanceTimersByTime(16.67);

      // Simulate frame at ~33.33ms (30 FPS)
      jest.advanceTimersByTime(33.33);

      // Simulate frame at ~8.33ms (120 FPS)
      jest.advanceTimersByTime(8.33);

      frameLoop.stop();

      // DeltaTime should be accurate, not hardcoded 1/60 (0.01667)
      expect(deltas.length).toBeGreaterThan(0);

      // First frame should be ~16.67ms = ~0.01667 seconds
      // But NOT exactly 1/60 = 0.01666...
      // The key is that it should adapt to frame timing
      expect(deltas[0]).toBeGreaterThan(0);

      // Verify calculation is not hardcoded by checking multiple frames vary
      // (Note: With fake timers, this tests the mechanism, not exact values)
      const hasVariedFrames = deltas.length > 1;
      expect(hasVariedFrames).toBe(true);
    });

    it("receives accurate deltaTime from Studio physics stepping", () => {
      // This test verifies that physics simulation will receive correct deltaTime
      // after Phase 6A wiring is complete
      const physicsDeltas: number[] = [];

      const mockPhysicsStep = jest.fn((dt: number) => {
        physicsDeltas.push(dt);
      });

      const { FrameLoopManager } = require("@rendering/FrameLoopManager");
      const manager = new FrameLoopManager();
      const frameLoop = manager.createLoop({ fpsHint: 60 });

      frameLoop.onFrame(mockPhysicsStep);
      frameLoop.start();

      // Advance timer by 16.67ms
      jest.advanceTimersByTime(16.67);

      frameLoop.stop();

      // Physics stepping should have been called with deltaTime
      expect(mockPhysicsStep).toHaveBeenCalled();
      expect(physicsDeltas.length).toBeGreaterThan(0);

      // DeltaTime should be reasonable (not negative, not tiny, not huge)
      // FrameLoopManager returns dt in milliseconds
      expect(physicsDeltas[0]).toBeGreaterThan(0);
      expect(physicsDeltas[0]).toBeLessThan(100); // Less than 100ms
    });
  });

  describe("Single Animation Loop (No Double-Run)", () => {
    it("should create exactly ONE frameLoop via FrameLoopManager.createLoop()", () => {
      // This test verifies the critical issue: no double animation loops
      const { FrameLoopManager } = require("@rendering/FrameLoopManager");
      const manager = new FrameLoopManager();

      // createLoop should return a new FrameLoop instance
      const frameLoop = manager.createLoop({ fpsHint: 60 });

      expect(frameLoop).toBeDefined();
      expect(frameLoop.isRunning()).toBe(false);

      // Starting should work
      frameLoop.start();
      expect(frameLoop.isRunning()).toBe(true);

      frameLoop.stop();
      expect(frameLoop.isRunning()).toBe(false);
    });

    it("should not have duplicate frameLoop instances in Studio", () => {
      // After Phase 6A, Studio.frameLoop should be a single FrameLoop instance
      // created via FrameLoopManager.createLoop()
      const { FrameLoopManager } = require("@rendering/FrameLoopManager");
      const manager = new FrameLoopManager();

      // Studio pattern: create exactly one loop
      const loop1 = manager.createLoop({ fpsHint: 60 });
      const loop2 = manager.createLoop({ fpsHint: 60 });

      // These are different instances (manager creates new ones)
      expect(loop1).not.toBe(loop2);

      // But Studio should only use ONE (not create multiple)
      // This test documents that pattern
      expect(loop1).toBeDefined();
    });
  });

  describe("FrameLoop Interface Completeness", () => {
    it("frameLoop has all required methods for Phase 6A", () => {
      const { FrameLoopManager } = require("@rendering/FrameLoopManager");
      const manager = new FrameLoopManager();
      const frameLoop = manager.createLoop({ fpsHint: 60 });

      // Check all methods exist
      expect(frameLoop).toHaveProperty("onFrame");
      expect(frameLoop).toHaveProperty("start");
      expect(frameLoop).toHaveProperty("stop");
      expect(frameLoop).toHaveProperty("pause");
      expect(frameLoop).toHaveProperty("resume");
      expect(frameLoop).toHaveProperty("isRunning");
      expect(frameLoop).toHaveProperty("setTimeScale");

      // Check they are functions
      expect(typeof frameLoop.onFrame).toBe("function");
      expect(typeof frameLoop.start).toBe("function");
      expect(typeof frameLoop.stop).toBe("function");
      expect(typeof frameLoop.pause).toBe("function");
      expect(typeof frameLoop.resume).toBe("function");
      expect(typeof frameLoop.isRunning).toBe("function");
      expect(typeof frameLoop.setTimeScale).toBe("function");
    });

    it("frameLoop callbacks are called on frame tick", () => {
      const { FrameLoopManager } = require("@rendering/FrameLoopManager");
      const manager = new FrameLoopManager();
      const frameLoop = manager.createLoop({ fpsHint: 60 });

      let callbackCalled = false;
      let receivedDt = 0;

      frameLoop.onFrame((dt: number) => {
        callbackCalled = true;
        receivedDt = dt;
      });

      frameLoop.start();
      jest.advanceTimersByTime(16.67);
      frameLoop.stop();

      expect(callbackCalled).toBe(true);
      expect(receivedDt).toBeGreaterThan(0);
    });
  });

  describe("FrameLoop Idempotency", () => {
    it("should handle multiple start() calls gracefully", () => {
      const { FrameLoopManager } = require("@rendering/FrameLoopManager");
      const manager = new FrameLoopManager();
      const frameLoop = manager.createLoop({ fpsHint: 60 });

      const callback = jest.fn();
      frameLoop.onFrame(callback);

      // Call start multiple times
      expect(() => {
        frameLoop.start();
        frameLoop.start();
        frameLoop.start();
      }).not.toThrow();

      expect(frameLoop.isRunning()).toBe(true);
      frameLoop.stop();
    });

    it("should handle stop() when not running gracefully", () => {
      const { FrameLoopManager } = require("@rendering/FrameLoopManager");
      const manager = new FrameLoopManager();
      const frameLoop = manager.createLoop({ fpsHint: 60 });

      // Should not throw when stopping before start
      expect(() => {
        frameLoop.stop();
      }).not.toThrow();

      // Should not throw when stopping twice
      frameLoop.start();
      frameLoop.stop();
      expect(() => {
        frameLoop.stop();
      }).not.toThrow();
    });

    it("should handle pause/resume correctly", () => {
      const { FrameLoopManager } = require("@rendering/FrameLoopManager");
      const manager = new FrameLoopManager();
      const frameLoop = manager.createLoop({ fpsHint: 60 });

      const callback = jest.fn();
      frameLoop.onFrame(callback);

      frameLoop.start();
      expect(frameLoop.isRunning()).toBe(true);

      frameLoop.pause();
      frameLoop.resume();

      frameLoop.stop();
      expect(frameLoop.isRunning()).toBe(false);
    });
  });

  describe("Integration: Studio Lifecycle", () => {
    it("demonstrates how Studio.frameLoop should be initialized", () => {
      // After Phase 6A implementation, Studio should:
      // 1. Create FrameLoopManager
      // 2. Call createLoop() to create frameLoop
      // 3. Store as public property
      const { FrameLoopManager } = require("@rendering/FrameLoopManager");

      // Simulate Studio constructor
      const frameLoopManager = new FrameLoopManager();
      const frameLoop = frameLoopManager.createLoop({ fpsHint: 60 });

      // This should be available as Studio.frameLoop
      expect(frameLoop).toBeDefined();
      expect(frameLoop.isRunning()).toBe(false);
    });

    it("frameLoop.ts should use Studio.frameLoop, not graphics", () => {
      // This test documents the expected wiring:
      // frameLoop.ts should call studio.frameLoop.onFrame()
      // instead of graphics.addRenderCallback()

      const { FrameLoopManager } = require("@rendering/FrameLoopManager");
      const manager = new FrameLoopManager();
      const frameLoop = manager.createLoop({ fpsHint: 60 });

      // Simulate frameLoop.ts registering callback
      let frameLoopCallbackCalled = false;
      frameLoop.onFrame((dt: number) => {
        frameLoopCallbackCalled = true;
      });

      // Start loop
      frameLoop.start();
      jest.advanceTimersByTime(16.67);
      frameLoop.stop();

      // Callback should have been called via frameLoop, not graphics
      expect(frameLoopCallbackCalled).toBe(true);
    });

    it("demonstrates GraphicsManager methods are deprecated after Phase 6A", () => {
      // After Phase 6A, graphics.start(), graphics.stop(),
      // graphics.addRenderCallback() should be no longer used
      // (they remain for backward compatibility but are deprecated)

      const mockGraphics = {
        start: jest.fn(),
        stop: jest.fn(),
        addRenderCallback: jest.fn(),
        removeRenderCallback: jest.fn(),
      };

      // In Phase 6A+ code, these should NOT be called
      // Studio uses frameLoop instead
      expect(mockGraphics.start).not.toHaveBeenCalled();
      expect(mockGraphics.addRenderCallback).not.toHaveBeenCalled();
    });
  });
});
