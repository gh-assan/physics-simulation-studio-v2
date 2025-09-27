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
  for (let i = 0; i < frames; i++) {
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), dt);
      // If mock stored plugin renderers, invoke them to simulate scene population
      const ro: any = studio.renderOrchestrator as any;
      if (Array.isArray(ro.__renderers)) {
        const scene = (studio.graphics as any).getScene?.();
        for (const r of ro.__renderers) {
          try {
            // Pass ECS world (studio.world) so renderers can access entities/components
            r.update(studio.world, scene, dt);
          } catch {
            /* ignore renderer errors in tests */
          }
        }
      }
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
