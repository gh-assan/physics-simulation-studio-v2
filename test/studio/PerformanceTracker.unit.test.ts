import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { getLogger } from "@core/SharedLogger";
import { PerformanceTracker } from "@studio/PerformanceTracker";

describe("PerformanceTracker", () => {
  it("emits runtime-performance-stats events on configured interval", () => {
    const bus = new ApplicationEventBus();
    const logger = getLogger();
    const perf = new PerformanceTracker(bus, logger, { intervalMs: 150 });
    const received: any[] = [];
    bus.subscribe("runtime-performance-stats", (p) => received.push(p));

    // Simulate 10 frames spaced 50ms apart (0..450ms)
    for (let i = 0; i < 10; i++) {
      const now = i * 50; // ms
      perf.update(0.016, now); // assume ~60fps frame time
    }

    // Expect emissions at ~150, ~300, ~450ms => at least 3 events
    expect(received.length).toBeGreaterThanOrEqual(3);
    const last = received[received.length - 1];
    expect(last).toHaveProperty("fps");
    expect(last).toHaveProperty("frameTime");
    expect(last).toHaveProperty("totalFrames");
  });

  it("can enable and dispose the performance panel", () => {
    const bus = new ApplicationEventBus();
    const logger = getLogger();
    const perf = new PerformanceTracker(bus, logger, { intervalMs: 100 });
    const handle = perf.enablePanel();
    expect(typeof handle.dispose).toBe("function");
    // Should be safe to dispose multiple times without throwing
    expect(() => handle.dispose()).not.toThrow();
    expect(() => handle.dispose()).not.toThrow();
  });
});
