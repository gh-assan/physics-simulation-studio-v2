import { Studio } from "@studio/Studio";

jest.useFakeTimers();

describe("Studio runtime-performance-stats event", () => {
  it("emits throttled runtime-performance-stats events (~500ms)", () => {
    const studio = new Studio();
    const received: any[] = [];
    studio.eventBus.subscribe("runtime-performance-stats", (p) => received.push(p));

    return studio.start().then(() => {
      // Advance time: simulate several frames at 16ms increments
      for (let i = 0; i < 40; i++) {
        jest.advanceTimersByTime(16);
      }
      // At ~640ms we expect at least 1 (probably 1) emission
      expect(received.length).toBeGreaterThanOrEqual(1);
      const first = received[0];
      expect(first).toHaveProperty("fps");
      expect(first).toHaveProperty("frameTime");
      expect(first).toHaveProperty("totalFrames");

      // Advance another 600ms, expect an additional emission
      const before = received.length;
      for (let i = 0; i < 40; i++) {
        jest.advanceTimersByTime(16);
      }
      expect(received.length).toBeGreaterThan(before);
    });
  });
});
