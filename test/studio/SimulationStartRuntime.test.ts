import { Studio } from "@studio/Studio";

// This test targets Task 16: ensuring that dispatching the DOM event 'studio-start-simulation'
// resumes the simulation (publishes runtime-resumed) and advances physics frames.
// It is expected to FAIL before the runtime fix if the resume path does not trigger stepping.

describe("SimulationStartRuntime (Task 16 pre-fix failing test)", () => {
  let studio: Studio;
  let published: Array<{ event: string; payload: any }> = [];

  beforeEach(async () => {
    published = [];
    studio = new Studio();
    await studio.start();

    // Force an initial pause to simulate user needing to press Start Simulation
    studio.pause();

    // Subscribe to events to capture resume semantics
    studio.eventBus.subscribe("runtime-resumed", (p) => published.push({ event: "runtime-resumed", payload: p }));
  });

  afterEach(() => {
    studio.pause();
  });

  it("should publish application-resumed and unpause when DOM event dispatched", () => {
    expect(studio.isPaused()).toBe(true);

    // Dispatch DOM event to simulate user pressing Start Simulation button
    window.dispatchEvent(new Event("studio-start-simulation"));

    // Resume should have been invoked
    expect(studio.isPaused()).toBe(false);
    const resumeEvents = published.filter((e) => e.event === "runtime-resumed");
    expect(resumeEvents.length).toBeGreaterThan(0);
  });

  it("should advance at least one frame (physics step) after start event", () => {
    // Spy on physics.step via method replacement (no any cast leakage outside this file)
    const spy = jest.spyOn((studio as any).physics, "step");
    expect(studio.isPaused()).toBe(true);

    window.dispatchEvent(new Event("studio-start-simulation"));

    // Manually invoke one frame via FrameLoop test hook
    const fl: any = (studio as any).frameLoop;
    if (typeof fl.__testGetCallbacks === "function") {
      fl.__testGetCallbacks()?.forEach((cb: any) => cb(1000 / 60, 1000 / 60));
    }

    expect(spy).toHaveBeenCalled(); // Should have stepped at least once
  });

  it("should not duplicate render callbacks when start event fired multiple times", () => {
    const fl: any = (studio as any).frameLoop;
    const initialCount = typeof fl.__testGetCallbacks === "function" ? fl.__testGetCallbacks()?.length || 0 : 0;

    window.dispatchEvent(new Event("studio-start-simulation"));
    window.dispatchEvent(new Event("studio-start-simulation"));
    window.dispatchEvent(new Event("studio-start-simulation"));

    const after = typeof fl.__testGetCallbacks === "function" ? fl.__testGetCallbacks()?.length || 0 : 0;
    expect(after).toBe(initialCount);
  });
});
