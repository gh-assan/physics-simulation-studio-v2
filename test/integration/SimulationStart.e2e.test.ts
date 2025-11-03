/**
 * E2E Diagnostic Test (Task 16): Simulation Start Regression
 * ---------------------------------------------------------------------------
 * Goal: Capture the current bug where triggering the "runtime-start" pathway
 * (via DOM custom event dispatched by UI Start Simulation button) does NOT actually
 * result in physics stepping / ECS system execution producing transform changes.
 *
 * Strategy:
 * 1. Instantiate full Studio (real plugin registry & rigid body plugin stack).
 * 2. Pause immediately to ensure a known state.
 * 3. Build a tiny tower (1 block) so we have a dynamic rigid body with gravity.
 * 4. Record initial Y position of that block's Position component.
 * 5. Dispatch the DOM event `studio-start-simulation` (mirrors clicking Start Simulation UI button).
 * 6. Verify studio reports unpaused (isPaused() === false).
 * 7. Manually drive render callbacks (GraphicsManager render loop abstraction) for N frames.
 *    Each callback should advance Studio's internal frame loop which in turn should:
 *      - Run PhysicsSystem (stepping Rapier world)
 *      - Synchronize body translation back to ECS Position
 * 8. After frames, assert that Position.y decreased (gravity) AND that performance metrics totalFrames advanced.
 *
 * EXPECTED (Healthy) Behavior: Position.y < initialY and totalFrames >= N.
 * CURRENT BUG (Failure Mode we want this test to expose): Either
 *   a) Studio remained paused (isPaused true) so no frame progression OR
 *   b) totalFrames increments but transform sync not occurring (Position unchanged) OR
 *   c) PhysicsSystem not registered / executed.
 *
 * Additional diagnostics captured here:
 *   - Whether the event bus emitted 'runtime-start'
 *   - Whether 'runtime-resumed' fired
 *   - Whether frames advanced despite paused state (indicates GraphicsManager running but loop early-returning)
 *
 * NOTE: This is a high-friction diagnostic test and may be replaced once the root
 * cause is fixed and a lower-level invariant test is introduced. Keep it for now
 * to avoid regressions during the fix.
 */

import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Studio } from "@studio/Studio";

// Updated for Phase 6A: Use FrameLoop test hook instead of deprecated GraphicsManager.renderCallbacks
function getFrameLoopCallbacks(studio: Studio): Array<(dtMs: number, elapsedMs: number) => void> {
  const fl: any = (studio as any).frameLoop;
  if (!fl || typeof fl.__testGetCallbacks !== "function") {
    throw new Error("FrameLoop test hook not available");
  }
  return fl.__testGetCallbacks() || [];
}

// Drive N frames manually (simulate requestAnimationFrame progression)
// We pass a delta in milliseconds (FrameLoop uses ms internally). The Studio frame loop callback ignores params so value chosen is not critical.
function advanceFrames(studio: Studio, frames: number): void {
  const callbacks = getFrameLoopCallbacks(studio);
  for (let i = 0; i < frames; i++) {
    callbacks.forEach((cb) => cb(1000 / 60, i * (1000 / 60)));
  }
}

// Heuristic threshold: 180 frames (~3 seconds at 60 FPS) should show clear gravity drop.
const FRAME_BUDGET = 180;

describe("E2E: Simulation Start Regression (Task16)", () => {
  let studio: Studio;
  let events: string[];

  beforeAll(() => {
    // Use real timers; we manually invoke callbacks so no need for fake timers here.
  });

  beforeEach(async () => {
    events = [];
    studio = new Studio();
    await studio.start();
    // Tap into event bus for diagnostics
    (studio.eventBus as any).subscribe("runtime-start", () => events.push("runtime-start"));
    (studio.eventBus as any).subscribe("runtime-resumed", () => events.push("runtime-resumed"));
    (studio.eventBus as any).subscribe("runtime-paused", () => events.push("runtime-paused"));
    studio.pause(); // Ensure known paused baseline
  });

  afterEach(() => {
    try {
      studio.pause();
    } catch (_e) {
      /* ignore pause errors in cleanup */
    }
  });

  it("after dispatching studio-start-simulation the physics should advance and Position should change (currently failing)", () => {
    // Arrange: build minimal dynamic scene
    (studio as any).buildScene("tower", {
      rows: 1,
      blocksPerRow: 1,
      spacing: 1,
    });
    const entity = studio.world.getEntities().find((e) => e.getComponent(PhysicsBody)?.rapierBody);
    expect(entity).toBeDefined();
    const pos = entity!.getComponent(Position)!;
    const startY = pos.y;

    // Act: trigger start through DOM event pathway (mirrors UI button) rather than direct resume()
    window.dispatchEvent(new Event("studio-start-simulation"));

    // Assert immediate unpaused transition
    expect(studio.isPaused()).toBe(false);

    // Advance frames via FrameLoop callbacks
    advanceFrames(studio, FRAME_BUDGET);

    const endY = pos.y;

    // Diagnostics (will appear if test fails)
    const metrics = (studio as any).getPerformanceMetrics?.() || {};

    // Core expectation: still unpaused after frames
    expect(studio.isPaused()).toBe(false);

    expect(endY).toBeLessThan(startY);
    // Secondary expectation: frames progressed at least ~FRAME_BUDGET (allow some tolerance if metrics counts differ)
    if (typeof metrics.totalFrames === "number") {
      expect(metrics.totalFrames).toBeGreaterThanOrEqual(FRAME_BUDGET * 0.9);
    }

    // Event expectations: with direct resume() first we expect application-resumed before simulation-start now
    const simIndex = events.indexOf("runtime-start");
    const resumeIndex = events.indexOf("runtime-resumed");
    if (simIndex !== -1 && resumeIndex !== -1) {
      expect(resumeIndex).toBeLessThan(simIndex);
    }
  });
});
