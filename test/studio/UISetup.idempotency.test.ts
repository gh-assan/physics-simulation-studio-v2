import { Studio } from "@studio/Studio";
import { setupStudioUI } from "@studio/uiSetup";

jest.useFakeTimers();

describe("UI setup idempotency", () => {
  it("can be invoked multiple times without throwing and controls still function", async () => {
    const studio = new Studio();
    await studio.start();

    // Call a second time deliberately
    expect(() => setupStudioUI(studio)).not.toThrow();

    // Pause/resume through event bus via simulation controls (simulate button calls)
    studio.pause();
    expect(studio.isPaused()).toBe(true);
    studio.resume();
    expect(studio.isPaused()).toBe(false);

    // Adjust time scale
    studio.setTimeScale(0.5);
    expect(studio.getTimeScale()).toBeCloseTo(0.5);
  });
});
