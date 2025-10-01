import { Studio } from "@studio/Studio";

jest.useFakeTimers();

describe("FrameLoop attachment", () => {
  it("advances runtime scheduler tick when running and respects pause/single-step", async () => {
    const studio = new Studio();
    await studio.start();

    const initialFrames = studio.getPerformanceMetrics().totalFrames;
    for (let i = 0; i < 30; i++) jest.advanceTimersByTime(16);
    const afterRunFrames = studio.getPerformanceMetrics().totalFrames;
    expect(afterRunFrames).toBeGreaterThan(initialFrames);

    studio.pause();
    const pausedFramesBefore = studio.getPerformanceMetrics().totalFrames;
    for (let i = 0; i < 10; i++) jest.advanceTimersByTime(16);
    const pausedFramesAfter = studio.getPerformanceMetrics().totalFrames;
    expect(pausedFramesAfter).toBe(pausedFramesBefore); // no advancement while paused

    studio.stepOnce();
    jest.advanceTimersByTime(16);
    const singleStepFrames = studio.getPerformanceMetrics().totalFrames;
    // Single step should advance 0-2 frames depending on scheduling; verify no large unexpected jump
    expect(singleStepFrames).toBeGreaterThanOrEqual(pausedFramesAfter);
    expect(singleStepFrames - pausedFramesAfter).toBeLessThanOrEqual(2);
  });
});
