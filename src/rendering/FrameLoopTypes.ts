/**
 * FrameLoopManager Types
 *
 * Purpose: Type definitions for animation loop management
 *
 * @module rendering/FrameLoopTypes
 */

/**
 * Options for creating a frame loop
 */
export interface FrameLoopOptions {
  /**
   * Target FPS hint for adaptive loops (not guaranteed)
   * @default undefined (requestAnimationFrame native timing)
   */
  fpsHint?: number;

  /**
   * Fixed timestep in milliseconds for physics loops
   * If provided, loop will run at this fixed rate regardless of frame rate
   * @default undefined (adaptive timing)
   */
  fixedStep?: number;

  /**
   * Maximum delta time to prevent spiral of death
   * @default 100 (ms)
   */
  maxDelta?: number;
}

/**
 * Frame callback function signature
 * @param deltaTime Time since last frame in milliseconds (scaled by timeScale)
 * @param elapsed Total elapsed time since loop started in milliseconds
 */
export type FrameCallback = (deltaTime: number, elapsed: number) => void;

/**
 * Unsubscribe function to remove a callback
 */
export type Unsubscribe = () => void;

/**
 * Loop performance metrics
 */
export interface LoopMetrics {
  /**
   * Current frames per second (smoothed over last second)
   */
  fps: number;

  /**
   * Average frame time in milliseconds
   */
  frameTime: number;

  /**
   * Number of dropped frames (when fixedStep accumulator overflows)
   */
  droppedFrames: number;
}

/**
 * Frame loop instance
 */
export interface FrameLoop {
  /**
   * Unique identifier for this loop
   */
  readonly id: string;

  /**
   * Register a callback to be called on each frame
   * @param callback Function to call with deltaTime and elapsed time
   * @returns Unsubscribe function
   */
  onFrame(callback: FrameCallback): Unsubscribe;

  /**
   * Start the loop (begins calling callbacks)
   */
  start(): void;

  /**
   * Stop the loop (stops calling callbacks)
   */
  stop(): void;

  /**
   * Pause the loop (stops time progression but keeps running)
   */
  pause(): void;

  /**
   * Resume a paused loop
   */
  resume(): void;

  /**
   * Check if loop is running
   */
  isRunning(): boolean;

  /**
   * Check if loop is paused
   */
  isPaused(): boolean;

  /**
   * Set time scale for slow-motion or fast-forward
   * @param scale Time scale multiplier (0.5 = half speed, 2.0 = double speed)
   */
  setTimeScale(scale: number): void;

  /**
   * Get current loop performance metrics
   */
  getMetrics(): LoopMetrics;

  /**
   * Dispose of this loop (stops and removes all callbacks)
   */
  dispose(): void;
}
