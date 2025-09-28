/**
 * Tests for performanceHelpers
 * These are written first (TDD) to define expected behavior before implementation.
 */
import { allEqual, average, measureSteps, stats } from "../performanceHelpers";

describe("performanceHelpers", () => {
  // Simple mock timer replicating interface used in tests (start/end advancing fixed duration)
  class FixedTimer {
    private current = 0;
    constructor(private readonly step: number) {}
    start() {
      /* no-op */
    }
    end(): number {
      this.current += this.step;
      return this.step;
    }
  }

  it("measureSteps collects N step durations using provided timer", () => {
    const timer = new FixedTimer(2.5);
    const durations = measureSteps({
      runs: 5,
      timer,
      step: () => {
        /* simulate physics step */
      },
    });
    expect(durations).toHaveLength(5);
    expect(durations.every((d) => d === 2.5)).toBe(true);
  });

  it("average computes arithmetic mean", () => {
    expect(average([2, 4, 6])).toBe(4);
  });

  it("allEqual detects uniform arrays", () => {
    expect(allEqual([1, 1, 1])).toBe(true);
    expect(allEqual([1, 2, 1])).toBe(false);
  });

  it("stats returns avg/min/max", () => {
    const result = stats([3, 3, 3]);
    expect(result).toEqual({ avg: 3, min: 3, max: 3 });
  });

  it("measureSteps throws on invalid runs", () => {
    const timer = new FixedTimer(1);
    expect(() => measureSteps({ runs: 0, timer, step: () => {} })).toThrow(
      /runs must be > 0/,
    );
  });
});
