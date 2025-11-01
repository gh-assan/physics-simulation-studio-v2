/**
 * FrameLoopManager - Multiple Independent Animation Loops
 *
 * Purpose: Manage multiple frame loops with different timing strategies
 * (adaptive FPS, fixed timestep, etc.)
 *
 * @module rendering/FrameLoopManager
 */

import { getLogger } from "@core/SharedLogger";
import type { FrameCallback, FrameLoop, FrameLoopOptions, LoopMetrics, Unsubscribe } from "./FrameLoopTypes";

const logger = getLogger();

/**
 * Internal loop implementation
 */
class FrameLoopImpl implements FrameLoop {
  public readonly id: string;

  private _callbacks: Set<FrameCallback> = new Set();
  private _running = false;
  private _paused = false;
  private _timeScale = 1.0;
  private _rafHandle: number | null = null;
  private _lastTime = 0;
  private _startTime = 0;
  private _accumulator = 0; // For fixed timestep
  private _disposed = false;

  // Metrics tracking
  private _frameCount = 0;
  private _lastFpsUpdate = 0;
  private _fps = 0;
  private _frameTimeSum = 0;
  private _droppedFrames = 0;

  private readonly _options: Required<FrameLoopOptions>;

  constructor(id: string, options: FrameLoopOptions = {}) {
    this.id = id;
    this._options = {
      fpsHint: options.fpsHint ?? 60,
      fixedStep: options.fixedStep ?? 0,
      maxDelta: options.maxDelta ?? 100,
    };
  }

  onFrame(callback: FrameCallback): Unsubscribe {
    this._callbacks.add(callback);
    return () => {
      this._callbacks.delete(callback);
    };
  }

  start(): void {
    if (this._running || this._disposed) {
      return;
    }

    this._running = true;
    this._lastTime = performance.now();
    this._startTime = this._lastTime;
    this._lastFpsUpdate = this._lastTime;
    this._accumulator = 0;
    this._scheduleFrame();
  }

  stop(): void {
    if (!this._running) {
      return;
    }

    this._running = false;
    if (this._rafHandle !== null) {
      cancelAnimationFrame(this._rafHandle);
      this._rafHandle = null;
    }
  }

  pause(): void {
    this._paused = true;
  }

  resume(): void {
    if (this._paused) {
      this._paused = false;
      // Reset lastTime to prevent large delta on resume
      this._lastTime = performance.now();
    }
  }

  isRunning(): boolean {
    return this._running;
  }

  isPaused(): boolean {
    return this._paused;
  }

  setTimeScale(scale: number): void {
    this._timeScale = Math.max(0, scale);
  }

  getMetrics(): LoopMetrics {
    return {
      fps: this._fps,
      frameTime: this._frameCount > 0 ? this._frameTimeSum / this._frameCount : 0,
      droppedFrames: this._droppedFrames,
    };
  }

  dispose(): void {
    if (this._disposed) {
      return;
    }

    this.stop();
    this._callbacks.clear();
    this._disposed = true;
  }

  /**
   * TEST ONLY: Get registered callbacks for manual testing
   * @internal
   */
  __testGetCallbacks?(): FrameCallback[] {
    return Array.from(this._callbacks);
  }

  /**
   * Schedule next frame
   */
  private _scheduleFrame(): void {
    if (!this._running || this._disposed) {
      return;
    }

    this._rafHandle = requestAnimationFrame((time) => {
      this._onFrame(time);
    });
  }

  /**
   * Handle frame callback
   */
  private _onFrame(currentTime: number): void {
    if (!this._running || this._disposed) {
      return;
    }

    // Calculate raw delta
    let rawDelta = currentTime - this._lastTime;
    this._lastTime = currentTime;

    // Cap delta to prevent spiral of death
    rawDelta = Math.min(rawDelta, this._options.maxDelta);

    // Update metrics
    this._updateMetrics(currentTime, rawDelta);

    // If paused, skip callbacks but keep scheduling
    if (this._paused) {
      this._scheduleFrame();
      return;
    }

    // Apply time scale
    const scaledDelta = rawDelta * this._timeScale;

    // Calculate elapsed time
    const elapsed = (currentTime - this._startTime) * this._timeScale;

    // Handle fixed timestep or adaptive
    if (this._options.fixedStep > 0) {
      this._handleFixedStep(scaledDelta, elapsed);
    } else {
      this._callCallbacks(scaledDelta, elapsed);
    }

    // Schedule next frame
    this._scheduleFrame();
  }

  /**
   * Handle fixed timestep loop (for physics)
   */
  private _handleFixedStep(delta: number, elapsed: number): void {
    const fixedStep = this._options.fixedStep;

    this._accumulator += delta;

    // Prevent spiral of death - drop frames if accumulator gets too large
    const maxAccumulator = fixedStep * 5; // Allow up to 5 steps of debt
    if (this._accumulator > maxAccumulator) {
      const dropped = Math.floor((this._accumulator - maxAccumulator) / fixedStep);
      this._droppedFrames += dropped;
      this._accumulator = maxAccumulator;
    }

    // Process accumulated time in fixed steps
    while (this._accumulator >= fixedStep) {
      this._callCallbacks(fixedStep, elapsed);
      this._accumulator -= fixedStep;
    }
  }

  /**
   * Call all registered callbacks
   */
  private _callCallbacks(deltaTime: number, elapsed: number): void {
    // Create array from callbacks to avoid issues with callbacks that unsubscribe
    const callbacks = Array.from(this._callbacks);

    for (const callback of callbacks) {
      try {
        callback(deltaTime, elapsed);
      } catch (error) {
        // Log error but continue with other callbacks
        logger.error("Error in frame callback:", error);
      }
    }
  } /**
   * Update performance metrics
   */
  private _updateMetrics(currentTime: number, frameTime: number): void {
    this._frameCount++;
    this._frameTimeSum += frameTime;

    // Update FPS every second
    const timeSinceLastUpdate = currentTime - this._lastFpsUpdate;
    if (timeSinceLastUpdate >= 1000) {
      this._fps = (this._frameCount / timeSinceLastUpdate) * 1000;
      this._frameCount = 0;
      this._frameTimeSum = 0;
      this._lastFpsUpdate = currentTime;
    }
  }
}

/**
 * FrameLoopManager - Manages multiple independent animation loops
 */
export class FrameLoopManager {
  private _loops: Map<string, FrameLoopImpl> = new Map();
  private _nextLoopId = 1;
  private _disposed = false;

  /**
   * Create a new frame loop
   * @param options Loop configuration
   * @returns New FrameLoop instance
   */
  createLoop(options?: FrameLoopOptions): FrameLoop {
    if (this._disposed) {
      throw new Error("Cannot create loop on disposed FrameLoopManager");
    }

    const id = `loop-${this._nextLoopId++}`;
    const loop = new FrameLoopImpl(id, options);

    this._loops.set(id, loop);

    return loop;
  }

  /**
   * Get a loop by ID
   * @param id Loop identifier
   * @returns Loop instance or undefined
   */
  getLoop(id: string): FrameLoop | undefined {
    return this._loops.get(id);
  }

  /**
   * Get all active loops
   */
  getAllLoops(): FrameLoop[] {
    return Array.from(this._loops.values());
  }

  /**
   * Stop and dispose all loops
   */
  dispose(): void {
    if (this._disposed) {
      return;
    }

    for (const loop of this._loops.values()) {
      loop.dispose();
    }

    this._loops.clear();
    this._disposed = true;
  }
}
