// Placeholder physics helpers for TDD – real logic implemented after failing tests observed.
import { Studio } from "@studio/Studio";

/**
 * advancePhysicsFrames
 * Deterministically advances the physics/render loop a fixed number of frames.
 * Uses the mocked renderOrchestrator.update exposed via Studio instance.
 */
export function advancePhysicsFrames(
  studio: Studio,
  frames: number,
  dt = 1 / 60,
): void {
  if (!Number.isInteger(frames) || frames <= 0) {
    throw new Error("frames must be a positive integer");
  }
  if (!studio.physics.isInitialized()) return;
  for (let i = 0; i < frames; i++) {
    runRenderCycle(studio, dt);
  }
}

/**
 * runRenderCycle
 * Executes a single deterministic render/physics pass for tests.
 * Separated from advancePhysicsFrames to reduce complexity & allow targeted stepping.
 */
export function runRenderCycle(studio: Studio, dt = 1 / 60): void {
  // Update orchestrator with underlying physics world (mocked implementation)
  studio.renderOrchestrator.update(studio.physics.getWorld(), dt);
  // If test harness stored lightweight renderers (no direct plugin refs here), invoke them
  const ro: any = studio.renderOrchestrator as any;
  const renderers: any[] | undefined = ro.__renderers;
  if (!Array.isArray(renderers) || renderers.length === 0) return;
  const scene = (studio.graphics as any).getScene?.();
  for (const r of renderers) {
    try {
      r.update(studio.world, scene, dt);
    } catch {
      /* swallow renderer errors to keep helper deterministic */
    }
  }
}

/**
 * waitForStablePhysics
 * Placeholder for potential future convergence detection (e.g., velocities below threshold).
 * Currently a no-op to keep API stable; can be expanded when needed by tests.
 */
export function waitForStablePhysics(
  _studio: Studio,
  _maxIterations = 120,
): void {
  // No-op: Implementation deferred until a test demands physical stabilization semantics.
}
