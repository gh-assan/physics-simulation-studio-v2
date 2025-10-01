/**
 * Unified runtime loop contract (Task 25) – replaces earlier preTick/step/postTick shape.
 * A plugin may contribute multiple loops (e.g., physics simulation, AI swarm logic).
 */
export interface IRuntimeLoopV2 {
  /** Stable identifier */
  id: string;
  /** Lower numbers execute earlier; default 100. */
  priority?: number;
  /** Whether the loop is currently active (can be toggled externally). */
  active?: boolean;
  /** Optional one-time async init before first tick. */
  init?(): Promise<void> | void;
  /** Per-frame update. dt in seconds. */
  tick(dt: number): void;
  /** Optional shutdown hook. */
  shutdown?(): Promise<void> | void;
}
