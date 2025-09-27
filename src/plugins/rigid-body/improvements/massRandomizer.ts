/**
 * Task 17: Deterministic Mass Randomizer
 * Mulberry32 PRNG implementation (tiny, dependency-free) for reproducible mass generation.
 * NOTE: Intentionally plugin-local – do not move to core.
 */

export interface MassGenParams {
  count: number;
  seed: string | number;
  min: number;
  max: number;
  precision?: number; // number of decimal places (default 3)
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toSeed(input: string | number): number {
  if (typeof input === "number" && Number.isFinite(input)) return input;
  let h = 2166136261 >>> 0;
  const str = String(input);
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function generateDeterministicMasses(params: MassGenParams): number[] {
  const { count, seed, min, max } = params;
  const precision = params.precision ?? 3;
  if (count <= 0)
    throw new Error("generateDeterministicMasses: count must be > 0");
  if (!(max > min))
    throw new Error("generateDeterministicMasses: max must be > min");
  const rng = mulberry32(toSeed(seed));
  const masses: number[] = [];
  const factor = Math.pow(10, precision);
  for (let i = 0; i < count; i++) {
    const r = rng();
    const value = min + r * (max - min);
    masses.push(Math.round(value * factor) / factor);
  }
  return masses;
}

export function generateSingleMass(
  seed: string | number,
  min: number,
  max: number,
  precision = 3,
): number {
  return generateDeterministicMasses({
    count: 1,
    seed,
    min,
    max,
    precision,
  })[0];
}
