/**
 * Custom Jest Matchers
 *
 * Enhanced assertion matchers for testing.
 * Provides cleaner, more expressive test assertions.
 *
 * Usage:
 * Import in test/setup.ts to register globally:
 * ```typescript
 * import './helpers/customMatchers';
 * ```
 *
 * Then use in tests:
 * ```typescript
 * expect({ before, after }).toHaveNoMemoryLeaks();
 * expect(state2).toMatchState(state1, 0.001);
 * ```
 */

import type { ResourceSnapshot } from "./rigid-body/resourceTracking";
import { detectLeaks } from "./rigid-body/resourceTracking";
import { compareStates, type StateSnapshot } from "./rigid-body/stateComparison";
import type { EntityStateSnapshot } from "./rigid-body/validationHelpers";

declare global {
  namespace jest {
    interface Matchers<R> {
      /**
       * Assert that two state snapshots match within tolerance
       */
      toMatchState(expected: StateSnapshot | EntityStateSnapshot, tolerance?: number): R;

      /**
       * Assert that no memory leaks occurred between two resource snapshots
       */
      toHaveNoMemoryLeaks(tolerance?: number): R;

      /**
       * Assert that a vector is approximately equal to another
       */
      toBeVector(expected: { x: number; y: number; z: number }, tolerance?: number): R;
    }
  }
}

expect.extend({
  /**
   * Match state snapshots with tolerance
   */
  toMatchState(received: StateSnapshot | EntityStateSnapshot, expected: StateSnapshot | EntityStateSnapshot, tolerance = 1e-10) {
    const result = compareStates(received as StateSnapshot, expected as StateSnapshot, tolerance);

    return {
      pass: result.equal,
      message: () => (result.equal ? `States match within tolerance ${tolerance}` : `States differ:\n${result.differences.map((d) => `  - ${d}`).join("\n")}`),
    };
  },

  /**
   * Check for memory leaks
   */
  toHaveNoMemoryLeaks(received: { before: ResourceSnapshot; after: ResourceSnapshot }, tolerance = 0) {
    const { before, after } = received;
    const report = detectLeaks(before, after, tolerance);

    return {
      pass: !report.hasLeaks,
      message: () =>
        report.hasLeaks
          ? `Memory leaks detected: ${report.message}\n` +
            `  Entities: ${before.entityCount} → ${after.entityCount} (${report.entityLeak >= 0 ? "+" : ""}${report.entityLeak})\n` +
            `  Components: ${before.componentCount} → ${after.componentCount} (${report.componentLeak >= 0 ? "+" : ""}${report.componentLeak})\n` +
            `  Listeners: ${before.listenerCount} → ${after.listenerCount} (${report.listenerLeak >= 0 ? "+" : ""}${report.listenerLeak})`
          : "No memory leaks detected",
    };
  },

  /**
   * Check vector equality with tolerance
   */
  toBeVector(received: { x: number; y: number; z: number }, expected: { x: number; y: number; z: number }, tolerance = 1e-10) {
    const xDiff = Math.abs(received.x - expected.x);
    const yDiff = Math.abs(received.y - expected.y);
    const zDiff = Math.abs(received.z - expected.z);

    const pass = xDiff <= tolerance && yDiff <= tolerance && zDiff <= tolerance;

    return {
      pass,
      message: () =>
        pass
          ? `Vector matches (${received.x}, ${received.y}, ${received.z})`
          : `Vector mismatch:\n` +
            `  Expected: (${expected.x}, ${expected.y}, ${expected.z})\n` +
            `  Received: (${received.x}, ${received.y}, ${received.z})\n` +
            `  Diff:     (${xDiff.toExponential(2)}, ${yDiff.toExponential(2)}, ${zDiff.toExponential(2)})\n` +
            `  Tolerance: ${tolerance}`,
    };
  },
});

// Export for explicit imports if needed
export {};
