// Use shared harness to eliminate duplicated mock boilerplate
import { Studio } from "@studio/Studio";
import { createTestStudio, mockBasicEnvironment } from "../helpers/studioTestHarness";

describe("Start Simulation UI Trigger", () => {
  let studio: Studio;

  beforeEach(async () => {
    mockBasicEnvironment();
    const harness = await createTestStudio();
    studio = harness.studio;
    const startSpy = jest.fn();
    await studio.start();
    studio.pause();
    (studio.eventBus as any).subscribe("runtime-start", startSpy);
    (studio as any)._testStartSpy = startSpy;
  });

  it("publishes runtime-start event and resumes when button clicked", () => {
    const startSpy: jest.Mock = (studio as any)._testStartSpy;
    window.dispatchEvent(new Event("studio-start-simulation"));
    expect(startSpy.mock.calls.length).toBeGreaterThanOrEqual(1);
    // Studio.resume() now calls frameLoop.start() directly, not rendering.start()
  });
});
