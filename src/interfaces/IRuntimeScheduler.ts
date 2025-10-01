/**
 * IRuntimeScheduler
 * ------------------
 * Coordinates a set of runtime loops contributed by plugins. Each loop
 * is initialized (optional) and then ticked every frame in priority order.
 * This abstraction allows Studio to remain unaware of physics or any
 * specific simulation engine – it simply advances the scheduler.
 */
import { IRuntimeLoopV2 } from "./IRuntimeLoopV2";

export interface IRuntimeScheduler {
  /** Register a new runtime loop. Duplicates by id are ignored. */
  register(loop: IRuntimeLoopV2): void;
  /** Remove a loop by id (future hot-reload support). */
  unregister(id: string): void;
  /** Advance all active loops with provided delta time (seconds). */
  tick(dt: number): void;
  /** Initialize all loops (calling loop.init if present) in priority order. */
  initAll(): Promise<void>;
  /** Shutdown all loops (calling loop.shutdown if present) reverse priority. */
  shutdownAll(): Promise<void>;
  /** Inject event bus for performance metric publishing. */
  setEventBus(bus: { publish: (evt: string, payload: any) => void }): void;
  /** Snapshot diagnostics for tests / UI. */
  getDiagnostics(): {
    loops: Array<{ id: string; priority: number; active: boolean; last?: number; max?: number; avg?: number }>;
  };
}
