/**
 * Runtime loop interface for simulation plugins to provide per-frame updates
 * Decouples core from physics-specific stepping logic
 */
export interface IRuntimeLoop {
  /**
   * Called before simulation step - setup phase
   * @param dt Delta time since last frame
   */
  preTick(dt: number): void;

  /**
   * Main simulation step - core simulation logic
   * @param dt Delta time since last frame
   */
  step(dt: number): void;

  /**
   * Called after simulation step - cleanup/post-processing phase
   * @param dt Delta time since last frame
   */
  postTick(dt: number): void;

  /**
   * Check if this runtime loop is currently active
   */
  readonly isActive: boolean;

  /**
   * Get runtime loop identifier for debugging
   */
  readonly id: string;
}
