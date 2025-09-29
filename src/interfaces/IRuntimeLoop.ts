/**
 * Generic runtime loop interface (no physics assumptions).
 * Plugins register one or more runtime loops which the core scheduler invokes per frame.
 */
export interface IRuntimeLoop {
  /** Optional async init hook. */
  init?(): Promise<void> | void;
  /** Per-frame tick (executed before rendering). */
  tick(dt: number): void;
  /** Optional cleanup hook. */
  dispose?(): void;
}
