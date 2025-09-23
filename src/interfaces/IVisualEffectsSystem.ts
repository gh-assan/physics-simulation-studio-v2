/**
 * IVisualEffectsSystem
 * Boundary for transient visual FX that should not live inside low-level rendering infrastructure.
 * Currently manages collision flash lifecycle (set + decay) independent of GraphicsManager concerns.
 */
export interface IVisualEffectsSystem {
  /** Trigger a short-lived collision flash effect for provided entity/mesh ids. */
  flashCollision(ids: string[]): void;
  /** Advance internal FX lifecycles (invoked once per frame). */
  update(): void;
}
