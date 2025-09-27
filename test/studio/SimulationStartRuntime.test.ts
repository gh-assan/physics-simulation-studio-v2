import { Studio } from "@studio/Studio";

// This test targets Task 16: ensuring that dispatching the DOM event 'studio-start-simulation'
// resumes the simulation (publishes application-resumed) and advances physics frames.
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
    studio.eventBus.subscribe("application-resumed", (p) =>
      published.push({ event: "application-resumed", payload: p }),
    );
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
    const resumeEvents = published.filter(
      (e) => e.event === "application-resumed",
    );
    expect(resumeEvents.length).toBeGreaterThan(0);
  });

  it("should advance at least one frame (physics step) after start event", () => {
    // Spy on physics.step via method replacement (no any cast leakage outside this file)
    const spy = jest.spyOn((studio as any).physics, "step");
    expect(studio.isPaused()).toBe(true);

    window.dispatchEvent(new Event("studio-start-simulation"));

    // Allow a short rAF cycle flush (simulated)
    // We cannot await real rAF in jsdom; instead manually invoke stored callbacks if accessible
    const gm: any = (studio as any).graphics;
    if (Array.isArray(gm.renderCallbacks) && gm.renderCallbacks.length > 0) {
      // Manually invoke one frame
      gm.renderCallbacks.forEach((cb: any) => cb(1 / 60));
    }

    expect(spy).toHaveBeenCalled(); // Should have stepped at least once
  });

  it("should not duplicate render callbacks when start event fired multiple times", () => {
    const gm: any = (studio as any).graphics;
    const initialCount = gm.renderCallbacks.length;

    window.dispatchEvent(new Event("studio-start-simulation"));
    window.dispatchEvent(new Event("studio-start-simulation"));
    window.dispatchEvent(new Event("studio-start-simulation"));

    // Render callback list should remain the same length (no duplication)
    expect(gm.renderCallbacks.length).toBe(initialCount);
  });
});
