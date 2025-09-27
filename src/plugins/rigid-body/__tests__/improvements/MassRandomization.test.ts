/**
 * Task 17 - Mass Randomization (TDD First)
 * These tests intentionally reference a not-yet-implemented helper `generateDeterministicMasses`.
 * They should fail (compile or runtime) until the helper is added under
 * `src/plugins/rigid-body/improvements/massRandomizer.ts`.
 */

describe("Task17: Mass Randomization Determinism", () => {
  it("produces identical mass list for same seed", () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const {
      generateDeterministicMasses,
    } = require("../../improvements/massRandomizer");
    const a1 = generateDeterministicMasses({
      count: 5,
      seed: "seed-A",
      min: 0.5,
      max: 5,
    });
    const a2 = generateDeterministicMasses({
      count: 5,
      seed: "seed-A",
      min: 0.5,
      max: 5,
    });
    expect(a1).toEqual(a2);
  });

  it("changes at least first value when seed differs", () => {
    const {
      generateDeterministicMasses,
    } = require("../../improvements/massRandomizer");
    const a = generateDeterministicMasses({
      count: 5,
      seed: "seed-A",
      min: 0.5,
      max: 5,
    });
    const b = generateDeterministicMasses({
      count: 5,
      seed: "seed-B",
      min: 0.5,
      max: 5,
    });
    expect(a[0]).not.toBe(b[0]);
  });

  it("keeps all masses within inclusive range", () => {
    const {
      generateDeterministicMasses,
    } = require("../../improvements/massRandomizer");
    const masses = generateDeterministicMasses({
      count: 20,
      seed: "range-seed",
      min: 0.5,
      max: 5,
    });
    for (const m of masses) {
      expect(m).toBeGreaterThanOrEqual(0.5);
      expect(m).toBeLessThanOrEqual(5);
    }
  });
});
