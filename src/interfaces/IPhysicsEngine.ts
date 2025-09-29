/**
 * Generic physics (or simulation) engine abstraction.
 * No concrete external engine types may appear in this interface.
 * Implementations may wrap any underlying library and expose only
 * opaque handles or primitive data to the rest of core.
 */
export interface IPhysicsEngine<TWorldHandle = unknown> {
  /** One-time async initialization for underlying engine/resources. */
  init(): Promise<void>;
  /** Advance simulation by current timestep (or provided dt if implementation supports). */
  step(dt?: number): void;
  /** Whether the engine has completed initialization. */
  isInitialized(): boolean;
  /** Set gravitational acceleration vector (if supported). */
  setGravity(g: { x: number; y: number; z: number }): void;
  /** Get current gravity vector (stable copy). */
  getGravity(): { x: number; y: number; z: number };
  /** Set fixed timestep (if engine supports fixed stepping). */
  setTimestep(dt: number): void;
  /** Retrieve configured timestep (seconds). */
  getTimestep(): number;
  /**
   * Return an opaque handle to underlying world/state for adapters needing
   * low-level access. Core must treat this as opaque; no assumptions about type.
   */
  getWorldHandle(): TWorldHandle;
}
