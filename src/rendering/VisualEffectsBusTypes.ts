/**
 * Generic payload for visual effects events
 */
export interface EffectPayload {
  [key: string]: unknown;
}

/**
 * Handler function for visual effects events
 */
export type EffectHandler = (payload: EffectPayload) => void;

/**
 * Unsubscribe function returned by register()
 */
export type Unsubscribe = () => void;

/**
 * Interface for visual effects event bus
 *
 * Provides a generic event system for coordinating visual effects
 * such as collision flashes, particle emissions, and custom animations.
 */
export interface IVisualEffectsBus {
  /**
   * Register an event handler for a specific event type
   * @param eventType - The event type to listen for
   * @param handler - The handler function to call when event is emitted
   * @returns Unsubscribe function to remove the handler
   * @throws If eventType is empty or handler is not a function
   */
  register(eventType: string, handler: EffectHandler): Unsubscribe;

  /**
   * Emit an event to all registered handlers
   * @param eventType - The event type to emit
   * @param payload - The event payload data
   * @throws If eventType is empty
   */
  emit(eventType: string, payload: EffectPayload): void;

  /**
   * Flash objects red to indicate collision
   * @param ids - Array of object IDs to flash
   * @param duration - Flash duration in milliseconds (default: 100)
   * @throws If ids is empty or invalid
   */
  flashCollision(ids: string[], duration?: number): void;

  /**
   * Highlight objects with emissive color (persistent)
   * @param ids - Array of object IDs to highlight
   * @param color - Highlight color (default: 0xffff00 yellow)
   * @throws If ids is empty or invalid
   */
  highlightObjects(ids: string[], color?: number): void;

  /**
   * Update active effects (call per frame)
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  update(deltaTime: number): void;

  /**
   * Dispose of all effects and handlers
   */
  dispose(): void;
}
