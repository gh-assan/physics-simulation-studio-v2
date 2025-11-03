import { advanceFrames, withIntegrationStudio } from "../helpers/integrationHelpers";

/**
 * Task 15 – No double physics stepping guard test.
 * This may PASS initially but protects against future regressions when refactoring loop.
 */
describe("No Double Physics Stepping (Task 15)", () => {
  it("invokes physics.step exactly once per frame including single-step mode", async () => {
    // Mock performance.now for deterministic timing
    const nowSpy = jest.spyOn(performance, "now");
    nowSpy.mockReset();
    let nowValue = 1000;
    nowSpy.mockImplementation(() => (nowValue += 16.67)); // Increment by 16.67ms each call

    await withIntegrationStudio(async ({ studio, tick }) => {
      // Run 10 frames unpaused
      studio.resume();
      const stepSpy = jest.spyOn((studio as any).physics, "step");
      advanceFrames(tick, 10);
      expect(stepSpy).toHaveBeenCalledTimes(10);

      // Pause and ensure no calls while paused
      studio.pause();
      advanceFrames(tick, 5);
      expect(stepSpy).toHaveBeenCalledTimes(10);

      // Single-step 3 times
      for (let i = 0; i < 3; i++) {
        studio.stepOnce();
        tick(0); // frameLoop uses performance.now() internally
      }
      expect(stepSpy).toHaveBeenCalledTimes(13);
    });
  });
});
