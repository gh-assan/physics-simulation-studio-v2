import { Studio } from "@studio/Studio";

jest.useFakeTimers();

describe("PerformanceStatsPanel", () => {
  it("creates panel element and updates text then disposes", async () => {
    const studio = new Studio(undefined, undefined, undefined, {
      performanceStatsIntervalMs: 200,
    });
    await studio.start();
    const handle = studio.enablePerformanceStatsPanel();
    // Force immediate stats emission
    jest.advanceTimersByTime(200);
    // There should be a panel element created (query DOM)
    const el = global.document?.querySelector('[data-perf-panel="true"]') as HTMLElement | null;
    expect(el).not.toBeNull();
    if (el) {
      const initial = el.textContent;
      jest.advanceTimersByTime(200);
      expect(el.textContent).not.toEqual(initial);
    }
    handle.dispose();
  });
});
