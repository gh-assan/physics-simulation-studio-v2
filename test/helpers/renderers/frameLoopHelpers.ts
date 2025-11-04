/**
 * Test helpers for FrameLoopManager tests
 */

import { jest } from "@jest/globals";

// ============================================================================
// Loop Creation Helpers
// ============================================================================

export function createManagerWithFakeTimers() {
  jest.useFakeTimers();
  const { FrameLoopManager } = require("@rendering/FrameLoopManager");
  return new FrameLoopManager();
}

export function createTestLoop(manager: any, options = {}) {
  return manager.createLoop(options);
}

export function createLoopWithCallback(manager: any, options = {}) {
  const loop = createTestLoop(manager, options);
  const callback = jest.fn();
  loop.onFrame(callback);
  return { loop, callback };
}

// ============================================================================
// State Assertion Helpers
// ============================================================================

export function expectRunning(loop: any) {
  expect(loop.isRunning()).toBe(true);
}

export function expectNotRunning(loop: any) {
  expect(loop.isRunning()).toBe(false);
}

export function expectPaused(loop: any) {
  expect(loop.isPaused()).toBe(true);
}

export function expectNotPaused(loop: any) {
  expect(loop.isPaused()).toBe(false);
}

// ============================================================================
// Loop Method Helpers
// ============================================================================

export function expectLoopMethods(loop: any) {
  expect(loop.start).toBeDefined();
  expect(loop.stop).toBeDefined();
  expect(loop.pause).toBeDefined();
  expect(loop.resume).toBeDefined();
  expect(loop.isRunning).toBeDefined();
}

// ============================================================================
// Callback Testing Helpers
// ============================================================================

export function advanceOneFrame() {
  jest.advanceTimersByTime(16.67); // One frame at 60fps
}

export function advanceFrames(count: number) {
  for (let i = 0; i < count; i++) {
    jest.advanceTimersByTime(16.67);
    jest.runOnlyPendingTimers();
  }
}

export function expectCallbackCalled(callback: jest.Mock, times?: number) {
  if (times !== undefined) {
    expect(callback).toHaveBeenCalledTimes(times);
  } else {
    expect(callback).toHaveBeenCalled();
  }
}

export function expectCallbackWithDeltaTime(callback: jest.Mock) {
  expect(callback).toHaveBeenCalledWith(expect.any(Number), expect.any(Number));
  const [deltaTime] = callback.mock.calls[0];
  expect(deltaTime).toBeGreaterThan(0);
}

export function expectCallbackWithElapsedTime(callback: jest.Mock) {
  const lastCall = callback.mock.calls[callback.mock.calls.length - 1];
  const [_deltaTime, elapsed] = lastCall;
  expect(elapsed).toBeGreaterThan(0);
}

// ============================================================================
// Metrics Helpers
// ============================================================================

export function expectMetrics(loop: any) {
  const metrics = loop.getMetrics();
  expect(metrics).toBeDefined();
  expect(metrics.fps).toBeDefined();
  expect(metrics.frameTime).toBeDefined();
  expect(metrics.droppedFrames).toBeDefined();
  expect(typeof metrics.fps).toBe("number");
  expect(typeof metrics.frameTime).toBe("number");
  expect(typeof metrics.droppedFrames).toBe("number");
}

export function expectFpsGreaterThanZero(loop: any) {
  const metrics = loop.getMetrics();
  expect(metrics.fps).toBeGreaterThan(0);
}
