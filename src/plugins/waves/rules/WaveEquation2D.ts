export type WaveState2D = {
  width: number;
  height: number;
  uPrev: Float32Array;
  u: Float32Array;
};

export type WaveStepParams2D = {
  dt: number;
  dx: number;
  c: number;
  damping: number;
};

export type WaveImpulse = {
  x: number;
  y: number;
  strength: number;
  radius: number;
};

function clamp01(v: number): number {
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return v;
}

function indexOf(x: number, y: number, width: number): number {
  return y * width + x;
}

export function applyImpulse(state: WaveState2D, impulse: WaveImpulse): WaveState2D {
  const { width, height } = state;
  const x0 = Math.floor(impulse.x);
  const y0 = Math.floor(impulse.y);
  const radius = Math.max(0, Math.floor(impulse.radius));

  const next: WaveState2D = {
    width,
    height,
    uPrev: new Float32Array(state.uPrev),
    u: new Float32Array(state.u),
  };

  if (x0 < 0 || x0 >= width || y0 < 0 || y0 >= height) return next;

  if (radius === 0) {
    next.u[indexOf(x0, y0, width)] += impulse.strength;
    return next;
  }

  const r2 = radius * radius;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;

      const x = x0 + dx;
      const y = y0 + dy;
      if (x < 0 || x >= width || y < 0 || y >= height) continue;

      // Simple radial falloff (deterministic and symmetric)
      const falloff = 1 - d2 / (r2 + 1);
      next.u[indexOf(x, y, width)] += impulse.strength * falloff;
    }
  }

  return next;
}

export function stepWave2D(state: WaveState2D, params: WaveStepParams2D): WaveState2D {
  const { width, height } = state;
  const damping = clamp01(params.damping);

  const dt = params.dt;
  const dx = params.dx;
  const c = params.c;

  const safeDx = dx > 0 ? dx : 1;
  const safeDt = dt > 0 ? dt : 0;
  const safeC = Number.isFinite(c) ? c : 0;

  const r = (safeC * safeDt) / safeDx;
  const r2 = r * r;

  const uNext = new Float32Array(width * height);

  // Fixed/clamped boundary: keep edges at 0.
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = indexOf(x, y, width);
      const u = state.u[i];
      const uPrev = state.uPrev[i];

      const laplacian = state.u[indexOf(x - 1, y, width)] + state.u[indexOf(x + 1, y, width)] + state.u[indexOf(x, y - 1, width)] + state.u[indexOf(x, y + 1, width)] - 4 * u;

      // Damped leapfrog-ish update.
      uNext[i] = (2 - damping) * u - (1 - damping) * uPrev + r2 * laplacian;

      if (!Number.isFinite(uNext[i])) uNext[i] = 0;
    }
  }

  return {
    width,
    height,
    uPrev: new Float32Array(state.u),
    u: uNext,
  };
}
