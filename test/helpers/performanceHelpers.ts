/**
 * performanceHelpers
 * Utilities to standardize performance measurement patterns in tests and reduce duplication.
 */
export interface MeasureStepsParams {
  runs: number;
  timer: { start: () => void; end: () => number };
  step: () => void | Promise<void>; // executes one physics/system step
}

export function measureSteps({
  runs,
  timer,
  step,
}: MeasureStepsParams): number[] {
  if (runs <= 0) throw new Error("measureSteps: runs must be > 0");
  const measurements: number[] = [];
  for (let i = 0; i < runs; i++) {
    timer.start();
    const result = step();
    // Allow step to be optionally async; ignore returned promise by design
    if (result && typeof (result as any).then === "function") {
      // Explicitly void to satisfy no-floating-promises rule
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      result as Promise<void>;
    }
    const duration = timer.end();
    measurements.push(duration);
  }
  return measurements;
}

export function average(values: number[]): number {
  if (!values.length) throw new Error("average: values must not be empty");
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function allEqual(values: number[]): boolean {
  if (values.length < 2) return true;
  const first = values[0];
  return values.every((v) => v === first);
}

export function stats(values: number[]): {
  avg: number;
  min: number;
  max: number;
} {
  if (!values.length) throw new Error("stats: values must not be empty");
  return {
    avg: average(values),
    min: Math.min(...values),
    max: Math.max(...values),
  };
}
