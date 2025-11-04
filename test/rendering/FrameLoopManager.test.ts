/**
 * Tests for FrameLoopManager - Multiple independent animation loops
 *
 * Purpose: Verify loop creation, start/stop/pause/resume, callbacks, metrics, timescale
 */

import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  advanceFrames,
  advanceOneFrame,
  createLoopWithCallback,
  createManagerWithFakeTimers,
  createTestLoop,
  expectCallbackCalled,
  expectCallbackWithDeltaTime,
  expectCallbackWithElapsedTime,
  expectFpsGreaterThanZero,
  expectLoopMethods,
  expectMetrics,
  expectNotPaused,
  expectNotRunning,
  expectPaused,
  expectRunning,
} from "@test/helpers/renderers/frameLoopHelpers";

describe("FrameLoopManager - Loop Creation", () => {
  let manager: any;

  beforeEach(() => {
    manager = createManagerWithFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should create a loop with default options", () => {
    const loop = createTestLoop(manager);
    expect(loop).toBeDefined();
    expectLoopMethods(loop);
  });

  it("should create a loop with adaptive FPS hint", () => {
    const loop = createTestLoop(manager, { fpsHint: 30 });
    expect(loop).toBeDefined();
  });

  it("should create a loop with fixed timestep", () => {
    const loop = createTestLoop(manager, { fixedStep: 16.67 });
    expect(loop).toBeDefined();
  });

  it("should create multiple independent loops", () => {
    const renderLoop = createTestLoop(manager, { fpsHint: 60 });
    const physicsLoop = createTestLoop(manager, { fixedStep: 16.67 });
    expect(renderLoop).toBeDefined();
    expect(physicsLoop).toBeDefined();
    expect(renderLoop).not.toBe(physicsLoop);
  });

  it("should assign unique ID to each loop", () => {
    const loop1 = createTestLoop(manager);
    const loop2 = createTestLoop(manager);
    expect(loop1.id).toBeDefined();
    expect(loop2.id).toBeDefined();
    expect(loop1.id).not.toBe(loop2.id);
  });
});

describe("FrameLoopManager - Start/Stop/Pause", () => {
  let manager: any;

  beforeEach(() => {
    manager = createManagerWithFakeTimers();
  });

  afterEach(() => {
    manager?.dispose();
    jest.useRealTimers();
  });

  it("should not be running initially", () => {
    const loop = createTestLoop(manager);
    expectNotRunning(loop);
  });

  it("should start loop and set isRunning to true", () => {
    const loop = createTestLoop(manager);
    loop.start();
    expectRunning(loop);
  });

  it("should stop loop and set isRunning to false", () => {
    const loop = createTestLoop(manager);
    loop.start();
    loop.stop();
    expectNotRunning(loop);
  });

  it("should pause loop without stopping callbacks", () => {
    const { loop } = createLoopWithCallback(manager);
    loop.start();
    loop.pause();
    expectPaused(loop);
    expectRunning(loop); // Still running, just paused
  });

  it("should resume paused loop", () => {
    const loop = createTestLoop(manager);
    loop.start();
    loop.pause();
    loop.resume();
    expectNotPaused(loop);
    expectRunning(loop);
  });

  it("should not throw on double start", () => {
    const loop = createTestLoop(manager);
    expect(() => {
      loop.start();
      loop.start();
    }).not.toThrow();
  });

  it("should not throw on double stop", () => {
    const loop = createTestLoop(manager);
    expect(() => {
      loop.stop();
      loop.stop();
    }).not.toThrow();
  });
});

describe("FrameLoopManager - Callbacks", () => {
  let manager: any;

  beforeEach(() => {
    manager = createManagerWithFakeTimers();
  });

  afterEach(() => {
    manager?.dispose();
    jest.useRealTimers();
  });

  it("should call onFrame callback when loop runs", () => {
    const { loop, callback } = createLoopWithCallback(manager);
    loop.start();
    advanceOneFrame();
    expectCallbackCalled(callback);
  });

  it("should pass deltaTime to callback", () => {
    const { loop, callback } = createLoopWithCallback(manager);
    loop.start();
    advanceOneFrame();
    expectCallbackWithDeltaTime(callback);
  });

  it("should pass elapsed time to callback", () => {
    const { loop, callback } = createLoopWithCallback(manager);
    loop.start();
    jest.advanceTimersByTime(50);
    expectCallbackWithElapsedTime(callback);
  });

  it("should support multiple callbacks on same loop", () => {
    const loop = createTestLoop(manager);
    const callback1 = jest.fn();
    const callback2 = jest.fn();
    loop.onFrame(callback1);
    loop.onFrame(callback2);
    loop.start();
    advanceOneFrame();
    expectCallbackCalled(callback1);
    expectCallbackCalled(callback2);
  });

  it("should return unsubscribe function from onFrame", () => {
    const loop = createTestLoop(manager);
    const callback = jest.fn();
    const unsubscribe = loop.onFrame(callback);
    expect(typeof unsubscribe).toBe("function");
  });

  it("should stop calling callback after unsubscribe", () => {
    const { loop, callback } = createLoopWithCallback(manager);
    const unsubscribe = loop.onFrame(callback);
    loop.start();
    advanceOneFrame();
    const firstCallCount = callback.mock.calls.length;
    unsubscribe();
    advanceOneFrame();
    expect(callback.mock.calls.length).toBe(firstCallCount);
  });

  it("should not call callbacks when paused", () => {
    const { loop, callback } = createLoopWithCallback(manager);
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
    manager = createManagerWithFakeTimers();
  });

  afterEach(() => {
    manager?.dispose();
    jest.useRealTimers();
  });

  it("should call fixed timestep callbacks with consistent delta", () => {
    const { loop, callback } = createLoopWithCallback(manager, { fixedStep: 16.67 });
    loop.start();
    jest.advanceTimersByTime(50); // ~3 frames at 16.67ms
    const deltas = callback.mock.calls.map((call) => call[0]);
    for (const delta of deltas) {
      expect(delta).toBeGreaterThan(15);
      expect(delta).toBeLessThan(18);
    }
  });

  it("should accumulate time debt for missed frames", () => {
    const { loop, callback } = createLoopWithCallback(manager, { fixedStep: 16.67 });
    loop.start();
    jest.advanceTimersByTime(50); // Should trigger multiple fixed steps
    expect(callback.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});

describe("FrameLoopManager - Time Scaling", () => {
  let manager: any;

  beforeEach(() => {
    manager = createManagerWithFakeTimers();
  });

  afterEach(() => {
    manager?.dispose();
    jest.useRealTimers();
  });

  it("should apply time scale to delta time", () => {
    const { loop, callback } = createLoopWithCallback(manager);
    loop.setTimeScale(0.5); // Half speed
    loop.start();
    advanceOneFrame();
    const [deltaTime] = callback.mock.calls[0];
    expect(deltaTime).toBeLessThan(16.67);
  });

  it("should support time scale > 1 for fast-forward", () => {
    const { loop, callback } = createLoopWithCallback(manager);
    loop.setTimeScale(2.0); // Double speed
    loop.start();
    advanceOneFrame();
    const [deltaTime] = callback.mock.calls[0];
    expect(deltaTime).toBeGreaterThan(16.67);
  });

  it("should support time scale = 0 for freeze", () => {
    const { loop, callback } = createLoopWithCallback(manager);
    loop.setTimeScale(0); // Freeze time
    loop.start();
    jest.advanceTimersByTime(50);
    for (const call of callback.mock.calls) {
      expect(call[0]).toBe(0);
    }
  });
});

describe("FrameLoopManager - Metrics", () => {
  let manager: any;

  beforeEach(() => {
    manager = createManagerWithFakeTimers();
  });

  afterEach(() => {
    manager?.dispose();
    jest.useRealTimers();
  });

  it("should provide metrics with fps", () => {
    const loop = createTestLoop(manager);
    expectMetrics(loop);
  });

  it("should provide metrics with frameTime", () => {
    const loop = createTestLoop(manager);
    const metrics = loop.getMetrics();
    expect(metrics.frameTime).toBeDefined();
    expect(typeof metrics.frameTime).toBe("number");
  });

  it("should provide metrics with droppedFrames", () => {
    const loop = createTestLoop(manager);
    const metrics = loop.getMetrics();
    expect(metrics.droppedFrames).toBeDefined();
    expect(typeof metrics.droppedFrames).toBe("number");
  });

  it("should update fps metric over time", () => {
    const loop = createTestLoop(manager);
    let frameCount = 0;
    loop.onFrame(() => frameCount++);
    loop.start();
    advanceFrames(60); // Run ~60 frames over 1000ms
    jest.advanceTimersByTime(20); // Trigger FPS calculation
    jest.runOnlyPendingTimers();
    expect(frameCount).toBeGreaterThan(0);
    expectFpsGreaterThanZero(loop);
  });
});

describe("FrameLoopManager - Disposal", () => {
  let manager: any;

  beforeEach(() => {
    manager = createManagerWithFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should stop all loops on manager disposal", () => {
    const loop1 = createTestLoop(manager);
    const loop2 = createTestLoop(manager);
    loop1.start();
    loop2.start();
    manager.dispose();
    expectNotRunning(loop1);
    expectNotRunning(loop2);
  });

  it("should dispose individual loop", () => {
    const { loop, callback } = createLoopWithCallback(manager);
    loop.start();
    loop.dispose();
    jest.advanceTimersByTime(50);
    expect(callback).not.toHaveBeenCalled();
  });

  it("should not throw on double disposal", () => {
    const loop = createTestLoop(manager);
    expect(() => {
      loop.dispose();
      loop.dispose();
    }).not.toThrow();
  });
});
