import { Studio } from "@studio/Studio";

jest.useFakeTimers();

describe("PerformanceStatsPanel", () => {
  it("creates panel element and updates text then disposes", async () => {
    const studio = new Studio(undefined, undefined, {
      performanceStatsIntervalMs: 200,
    });
    await studio.start();
    const panel = studio.enablePerformanceStatsPanel();
    const el = document.querySelector(
      '[data-perf-panel="true"]',
    ) as HTMLElement | null;
    expect(el).toBeTruthy();

    // advance enough time for at least one performance-stats event
    jest.advanceTimersByTime(600);
    expect(el && /fps:/.test(el.textContent || "")).toBe(true);

    panel.dispose();
    const elAfter = document.querySelector('[data-perf-panel="true"]');
    expect(elAfter).toBeNull();
  });
});
