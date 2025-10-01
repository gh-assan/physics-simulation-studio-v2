import { Studio } from "@studio/Studio";

jest.useFakeTimers();

describe("Custom performanceStatsIntervalMs", () => {
  it("emits more frequent events with shorter interval", async () => {
    const studio = new Studio(undefined, undefined, undefined, {
      performanceStatsIntervalMs: 200,
    });
    const received: any[] = [];
    studio.eventBus.subscribe("runtime-performance-stats", (p) => received.push(p));
    await studio.start();

    // 1000ms total advanced; with 200ms interval expect at least 4 events
    for (let i = 0; i < 1000 / 16; i++) {
      jest.advanceTimersByTime(16);
    }
    expect(received.length).toBeGreaterThanOrEqual(4);
  });
});
