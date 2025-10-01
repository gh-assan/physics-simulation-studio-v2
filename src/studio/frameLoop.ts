import { Studio } from "./Studio";

/**
 * attachFrameLoop
 * Extracted from Studio.start() to reduce file size and isolate timing logic.
 * Registers a render callback with the graphics manager and starts rendering.
 */
export function attachFrameLoop(studio: Studio) {
  const g = studio.graphics;
  const effects = (studio as any).visualEffectsSystem;

  // initialize last frame timestamp
  (studio as any).lastFrameTime = performance.now();

  g.addRenderCallback(() => {
    const currentTime = performance.now();
    let rawDelta = (currentTime - (studio as any).lastFrameTime) / 1000;
    if (rawDelta <= 0) rawDelta = 0.000001;
    (studio as any).lastFrameTime = currentTime;

    if ((studio as any).isPausedState && !(studio as any).singleStepRequested) {
      return; // paused, no update
    }

    const scaled = rawDelta * (studio as any).timeScale;
    (studio as any).currentDeltaTime = scaled;
    const wasSingleStep = (studio as any).singleStepRequested;
    (studio as any).singleStepRequested = false;

    // Perf metrics
    (studio as any).perf.update(rawDelta, currentTime);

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

  g.start();
}
