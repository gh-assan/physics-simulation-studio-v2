import { Studio } from "@studio/Studio";

/**
 * Task 15 – No double physics stepping guard test.
 * This may PASS initially but protects against future regressions when refactoring loop.
 */
describe("No Double Physics Stepping (Task 15)", () => {
  let studio: Studio;
  let tick: (dt: number) => void;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
    tick = (studio as any).graphics.renderCallbacks[0];
  });

  afterEach(() => studio.pause());

  it("invokes physics.step exactly once per frame including single-step mode", () => {
    const stepSpy = jest.spyOn((studio as any).physics, "step");
    // Run 10 frames unpaused
    for (let i = 0; i < 10; i++) tick(1000 / 60);
    expect(stepSpy).toHaveBeenCalledTimes(10);

    // Pause and ensure no calls while paused
    studio.pause();
    for (let i = 0; i < 5; i++) tick(1000 / 60);
    expect(stepSpy).toHaveBeenCalledTimes(10);

    // Single-step 3 times
    for (let i = 0; i < 3; i++) {
      studio.stepOnce();
      tick(1000 / 60);
    }
    expect(stepSpy).toHaveBeenCalledTimes(13);
  });
});
