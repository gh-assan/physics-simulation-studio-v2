import { applyImpulse, stepWave2D } from "../../rules/WaveEquation2D";

function idx(x: number, y: number, width: number): number {
  return y * width + x;
}

function createEmptyState(width: number, height: number): { width: number; height: number; uPrev: Float32Array; u: Float32Array } {
  return {
    width,
    height,
    uPrev: new Float32Array(width * height),
    u: new Float32Array(width * height),
  };
}

describe("WaveEquation2D", () => {
  it("keeps an all-zero state at zero", () => {
    const state = createEmptyState(5, 5);

    const next = stepWave2D(state, { dt: 1 / 60, dx: 1, c: 1, damping: 0.02 });

    expect(Array.from(next.u)).toEqual(Array.from(state.u));
  });

  it("propagates symmetrically from a centered impulse (one step)", () => {
    const width = 5;
    const initial = createEmptyState(width, 5);

    const withImpulse = applyImpulse(initial, { x: 2, y: 2, strength: 1, radius: 0 });
    const next = stepWave2D(withImpulse, { dt: 1 / 60, dx: 1, c: 1, damping: 0.02 });

    const left = next.u[idx(1, 2, width)];
    const right = next.u[idx(3, 2, width)];
    const up = next.u[idx(2, 1, width)];
    const down = next.u[idx(2, 3, width)];

    expect(left).toBeCloseTo(right, 7);
    expect(up).toBeCloseTo(down, 7);
    expect(left).toBeCloseTo(up, 7);
  });

  it("is deterministic for identical inputs", () => {
    const base = createEmptyState(7, 7);

    const a0 = applyImpulse(base, { x: 3, y: 3, strength: 0.5, radius: 1 });
    const b0 = applyImpulse(base, { x: 3, y: 3, strength: 0.5, radius: 1 });

    const params = { dt: 1 / 60, dx: 1, c: 1, damping: 0.02 };

    const a1 = stepWave2D(a0, params);
    const b1 = stepWave2D(b0, params);

    expect(Array.from(a1.u)).toEqual(Array.from(b1.u));
    expect(Array.from(a1.uPrev)).toEqual(Array.from(b1.uPrev));
  });
});
