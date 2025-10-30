/**
 * Tests for FrameLoopManager - Multiple independent animation loops
 *
 * Purpose: Verify loop creation, start/stop/pause/resume, callbacks, metrics, timescale
 */

import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";

describe("FrameLoopManager - Loop Creation", () => {
  let manager: any;

  beforeEach(() => {
    // Will import from @rendering/FrameLoopManager
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should create a loop with default options", () => {
    // Expected compilation error: module doesn't exist yet (RED phase)
    const { FrameLoopManager } = require("@rendering/FrameLoopManager");
    manager = new FrameLoopManager();

    const loop = manager.createLoop();

    expect(loop).toBeDefined();
    expect(loop.start).toBeDefined();
    expect(loop.stop).toBeDefined();
    expect(loop.pause).toBeDefined();
    expect(loop.resume).toBeDefined();
    expect(loop.isRunning).toBeDefined();
  });

  it("should create a loop with adaptive FPS hint", () => {
    const { FrameLoopManager } = require("@rendering/FrameLoopManager");
    manager = new FrameLoopManager();

    const loop = manager.createLoop({ fpsHint: 30 });

    expect(loop).toBeDefined();
  });

  it("should create a loop with fixed timestep", () => {
    const { FrameLoopManager } = require("@rendering/FrameLoopManager");
    manager = new FrameLoopManager();

    const loop = manager.createLoop({ fixedStep: 16.67 });

    expect(loop).toBeDefined();
  });

  it("should create multiple independent loops", () => {
    const { FrameLoopManager } = require("@rendering/FrameLoopManager");
    manager = new FrameLoopManager();

    const renderLoop = manager.createLoop({ fpsHint: 60 });
    const physicsLoop = manager.createLoop({ fixedStep: 16.67 });

    expect(renderLoop).toBeDefined();
    expect(physicsLoop).toBeDefined();
    expect(renderLoop).not.toBe(physicsLoop);
  });

  it("should assign unique ID to each loop", () => {
    const { FrameLoopManager } = require("@rendering/FrameLoopManager");
    manager = new FrameLoopManager();

    const loop1 = manager.createLoop();
    const loop2 = manager.createLoop();

    expect(loop1.id).toBeDefined();
    expect(loop2.id).toBeDefined();
    expect(loop1.id).not.toBe(loop2.id);
  });
});

describe("FrameLoopManager - Start/Stop/Pause", () => {
  let manager: any;

  beforeEach(() => {
    jest.useFakeTimers();
    const { FrameLoopManager } = require("@rendering/FrameLoopManager");
    manager = new FrameLoopManager();
  });

  afterEach(() => {
    manager?.dispose();
    jest.useRealTimers();
  });

  it("should not be running initially", () => {
    const loop = manager.createLoop();

    expect(loop.isRunning()).toBe(false);
  });

  it("should start loop and set isRunning to true", () => {
    const loop = manager.createLoop();

    loop.start();

    expect(loop.isRunning()).toBe(true);
  });

  it("should stop loop and set isRunning to false", () => {
    const loop = manager.createLoop();

    loop.start();
    loop.stop();

    expect(loop.isRunning()).toBe(false);
  });

  it("should pause loop without stopping callbacks", () => {
    const loop = manager.createLoop();
    const callback = jest.fn();

    loop.onFrame(callback);
    loop.start();
    loop.pause();

    expect(loop.isPaused()).toBe(true);
    expect(loop.isRunning()).toBe(true); // Still running, just paused
  });

  it("should resume paused loop", () => {
    const loop = manager.createLoop();

    loop.start();
    loop.pause();
    loop.resume();

    expect(loop.isPaused()).toBe(false);
    expect(loop.isRunning()).toBe(true);
  });

  it("should not throw on double start", () => {
    const loop = manager.createLoop();

    expect(() => {
      loop.start();
      loop.start();
    }).not.toThrow();
  });

  it("should not throw on double stop", () => {
    const loop = manager.createLoop();

    expect(() => {
      loop.stop();
      loop.stop();
    }).not.toThrow();
  });
});

describe("FrameLoopManager - Callbacks", () => {
  let manager: any;

  beforeEach(() => {
    jest.useFakeTimers();
    const { FrameLoopManager } = require("@rendering/FrameLoopManager");
    manager = new FrameLoopManager();
  });

  afterEach(() => {
    manager?.dispose();
    jest.useRealTimers();
  });

  it("should call onFrame callback when loop runs", () => {
    const loop = manager.createLoop();
    const callback = jest.fn();

    loop.onFrame(callback);
    loop.start();

    jest.advanceTimersByTime(16.67); // One frame at 60fps

    expect(callback).toHaveBeenCalled();
  });

  it("should pass deltaTime to callback", () => {
    const loop = manager.createLoop();
    const callback = jest.fn();

    loop.onFrame(callback);
    loop.start();

    jest.advanceTimersByTime(16.67);

    expect(callback).toHaveBeenCalledWith(expect.any(Number), expect.any(Number));
    const [deltaTime] = callback.mock.calls[0];
    expect(deltaTime).toBeGreaterThan(0);
  });

  it("should pass elapsed time to callback", () => {
    const loop = manager.createLoop();
    const callback = jest.fn();

    loop.onFrame(callback);
    loop.start();

    jest.advanceTimersByTime(50);

    const [_deltaTime, elapsed] = callback.mock.calls[callback.mock.calls.length - 1];
    expect(elapsed).toBeGreaterThan(0);
  });

  it("should support multiple callbacks on same loop", () => {
    const loop = manager.createLoop();
    const callback1 = jest.fn();
    const callback2 = jest.fn();

    loop.onFrame(callback1);
    loop.onFrame(callback2);
    loop.start();

    jest.advanceTimersByTime(16.67);

    expect(callback1).toHaveBeenCalled();
    expect(callback2).toHaveBeenCalled();
  });

  it("should return unsubscribe function from onFrame", () => {
    const loop = manager.createLoop();
    const callback = jest.fn();

    const unsubscribe = loop.onFrame(callback);

    expect(typeof unsubscribe).toBe("function");
  });

  it("should stop calling callback after unsubscribe", () => {
    const loop = manager.createLoop();
    const callback = jest.fn();

    const unsubscribe = loop.onFrame(callback);
    loop.start();

    jest.advanceTimersByTime(16.67);
    const firstCallCount = callback.mock.calls.length;

    unsubscribe();
    jest.advanceTimersByTime(16.67);

    expect(callback.mock.calls.length).toBe(firstCallCount);
  });

  it("should not call callbacks when paused", () => {
    const loop = manager.createLoop();
    const callback = jest.fn();

    loop.onFrame(callback);
    loop.start();
    loop.pause();

    callback.mockClear();
    jest.advanceTimersByTime(50);

    expect(callback).not.toHaveBeenCalled();
  });
});

describe("FrameLoopManager - Fixed Timestep", () => {
  let manager: any;

  beforeEach(() => {
    jest.useFakeTimers();
    const { FrameLoopManager } = require("@rendering/FrameLoopManager");
    manager = new FrameLoopManager();
  });

  afterEach(() => {
    manager?.dispose();
    jest.useRealTimers();
  });

  it("should call fixed timestep callbacks with consistent delta", () => {
    const loop = manager.createLoop({ fixedStep: 16.67 });
    const callback = jest.fn();

    loop.onFrame(callback);
    loop.start();

    jest.advanceTimersByTime(50); // ~3 frames at 16.67ms

    const deltas = callback.mock.calls.map((call) => call[0]);
    // All deltas should be close to 16.67ms (within tolerance)
    for (const delta of deltas) {
      expect(delta).toBeGreaterThan(15);
      expect(delta).toBeLessThan(18);
    }
  });

  it("should accumulate time debt for missed frames", () => {
    const loop = manager.createLoop({ fixedStep: 16.67 });
    const callback = jest.fn();

    loop.onFrame(callback);
    loop.start();

    // Simulate frame taking 50ms (should trigger 3 fixed steps)
    jest.advanceTimersByTime(50);

    expect(callback.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});

describe("FrameLoopManager - Time Scaling", () => {
  let manager: any;

  beforeEach(() => {
    jest.useFakeTimers();
    const { FrameLoopManager } = require("@rendering/FrameLoopManager");
    manager = new FrameLoopManager();
  });

  afterEach(() => {
    manager?.dispose();
    jest.useRealTimers();
  });

  it("should apply time scale to delta time", () => {
    const loop = manager.createLoop();
    const callback = jest.fn();

    loop.setTimeScale(0.5); // Half speed
    loop.onFrame(callback);
    loop.start();

    jest.advanceTimersByTime(16.67);

    const [deltaTime] = callback.mock.calls[0];
    expect(deltaTime).toBeLessThan(16.67);
  });

  it("should support time scale > 1 for fast-forward", () => {
    const loop = manager.createLoop();
    const callback = jest.fn();

    loop.setTimeScale(2.0); // Double speed
    loop.onFrame(callback);
    loop.start();

    jest.advanceTimersByTime(16.67);

    const [deltaTime] = callback.mock.calls[0];
    expect(deltaTime).toBeGreaterThan(16.67);
  });

  it("should support time scale = 0 for freeze", () => {
    const loop = manager.createLoop();
    const callback = jest.fn();

    loop.setTimeScale(0); // Freeze time
    loop.onFrame(callback);
    loop.start();

    jest.advanceTimersByTime(50);

    const calls = callback.mock.calls;
    for (const call of calls) {
      expect(call[0]).toBe(0);
    }
  });
});

describe("FrameLoopManager - Metrics", () => {
  let manager: any;

  beforeEach(() => {
    jest.useFakeTimers();
    const { FrameLoopManager } = require("@rendering/FrameLoopManager");
    manager = new FrameLoopManager();
  });

  afterEach(() => {
    manager?.dispose();
    jest.useRealTimers();
  });

  it("should provide metrics with fps", () => {
    const loop = manager.createLoop();

    const metrics = loop.getMetrics();

    expect(metrics).toBeDefined();
    expect(metrics.fps).toBeDefined();
    expect(typeof metrics.fps).toBe("number");
  });

  it("should provide metrics with frameTime", () => {
    const loop = manager.createLoop();

    const metrics = loop.getMetrics();

    expect(metrics.frameTime).toBeDefined();
    expect(typeof metrics.frameTime).toBe("number");
  });

  it("should provide metrics with droppedFrames", () => {
    const loop = manager.createLoop();

    const metrics = loop.getMetrics();

    expect(metrics.droppedFrames).toBeDefined();
    expect(typeof metrics.droppedFrames).toBe("number");
  });

  it("should update fps metric over time", () => {
    const loop = manager.createLoop();
    let frameCount = 0;
    loop.onFrame(() => {
      frameCount++;
    });
    loop.start();

    // Advance time and run frames - FPS updates after >= 1000ms
    // Run ~60 frames over 1000ms
    for (let i = 0; i < 60; i++) {
      jest.advanceTimersByTime(16.67);
      jest.runOnlyPendingTimers();
    }

    // Advance a bit more to trigger FPS calculation (needs >= 1000ms)
    jest.advanceTimersByTime(20);
    jest.runOnlyPendingTimers();

    const metrics = loop.getMetrics();
    expect(frameCount).toBeGreaterThan(0); // Frames actually ran
    expect(metrics.fps).toBeGreaterThan(0); // FPS was calculated
  });
});

describe("FrameLoopManager - Disposal", () => {
  let manager: any;

  beforeEach(() => {
    jest.useFakeTimers();
    const { FrameLoopManager } = require("@rendering/FrameLoopManager");
    manager = new FrameLoopManager();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should stop all loops on manager disposal", () => {
    const loop1 = manager.createLoop();
    const loop2 = manager.createLoop();

    loop1.start();
    loop2.start();

    manager.dispose();

    expect(loop1.isRunning()).toBe(false);
    expect(loop2.isRunning()).toBe(false);
  });

  it("should dispose individual loop", () => {
    const loop = manager.createLoop();
    const callback = jest.fn();

    loop.onFrame(callback);
    loop.start();

    loop.dispose();

    jest.advanceTimersByTime(50);
    expect(callback).not.toHaveBeenCalled();
  });

  it("should not throw on double disposal", () => {
    const loop = manager.createLoop();

    expect(() => {
      loop.dispose();
      loop.dispose();
    }).not.toThrow();
  });
});
