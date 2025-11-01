import { Studio } from "./Studio";

/**
 * attachFrameLoop
 * Extracted from Studio.start() to reduce file size and isolate timing logic.
 * Phase 6A: Now uses FrameLoopManager for animation loop management (not graphics).
 * Registers a render callback with the FrameLoopManager and starts rendering.
 */
export function attachFrameLoop(studio: Studio) {
  const frameLoop = studio.frameLoop;
  const effects = (studio as any).visualEffectsSystem;

  // initialize last frame timestamp
  (studio as any).lastFrameTime = performance.now();

  // FrameLoopManager invokes callbacks with (deltaMs, elapsedMs). Tests may manually call with a synthetic delta.
  frameLoop.onFrame((deltaMs?: number) => {
    const nowMs = performance.now();
    let rawDeltaSeconds: number;
    if (typeof deltaMs === "number" && deltaMs > 0) {
      // Use provided delta (already time-scaled by FrameLoopImpl) converting ms -> seconds
      rawDeltaSeconds = deltaMs / 1000;
      (studio as any).lastFrameTime = nowMs; // maintain progression for metrics
    } else {
      // Fallback: derive from performance.now difference
      let rawDelta = (nowMs - (studio as any).lastFrameTime) / 1000;
      if (rawDelta <= 0) rawDelta = 0.000001;
      rawDeltaSeconds = rawDelta;
      (studio as any).lastFrameTime = nowMs;
    }

    if ((studio as any).isPausedState && !(studio as any).singleStepRequested) {
      return; // paused, no update
    }

    const scaled = rawDeltaSeconds * (studio as any).timeScale;
    (studio as any).currentDeltaTime = scaled;
    const wasSingleStep = (studio as any).singleStepRequested;
    (studio as any).singleStepRequested = false;

    // Perf metrics
    (studio as any).perf.update(rawDeltaSeconds, nowMs);

    try {
      (studio as any).runtimeScheduler.tick((studio as any).currentDeltaTime);
      const dtMs = (studio as any).currentDeltaTime * 1000;
      (studio as any).world.run?.(dtMs);
    } catch {
      /* ignore scheduler/world errors */
    }
    try {
      (studio as any).renderOrchestrator.update((studio as any).currentDeltaTime);
    } catch {
      /* ignore render errors */
    }
    try {
      effects?.update();
    } catch {
      /* ignore effects errors */
    }

    if (wasSingleStep && (studio as any).isPausedState) {
      return; // stay paused after single step
    }
  });

  frameLoop.start();
}
