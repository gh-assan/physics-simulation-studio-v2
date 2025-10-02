import { createOrbitTestHarness, ONE_HOUR, SECONDS_PER_YEAR } from "./orbitTestSupport";

/**
 * Multi-body eccentric metrics test (initially RED until per-body metrics exposed — now expects pass).
 * Procedure:
 *  - Initialize multi-body system (Sun, Earth, Mars)
 *  - Impart small eccentricity to Mars (~0.05) using helper
 *  - Run > 1.2 Mars years to collect perihelion/aphelion extremes
 *  - Assert derived eccentricity within 6% and ratio within 4%
 */

describe("SolarSystemPlugin multi-body eccentric metrics", () => {
  it("derives Mars eccentricity and ratio within tolerance", () => {
    const { plugin, loop } = createOrbitTestHarness();
    (plugin as any).__initMultiBodySystem?.();
    (plugin as any).__configureEccentricForBody?.("mars", 0.05);

    const marsYear = 686.98 * 24 * 3600;
    let sim = 0;
    const target = marsYear * 1.25; // run long enough for multiple extrema updates
    while (sim < target) {
      loop.tick(ONE_HOUR);
      sim += ONE_HOUR;
    }

    const marsMetrics = (plugin as any).getLatestOrbitMetricsFor?.("mars");
    expect(marsMetrics).toBeDefined();
    const targetE = 0.05;
    const eRel = Math.abs(marsMetrics.eccentricity - targetE) / targetE;
    expect(eRel).toBeLessThan(0.06);
    const expectedRatio = (1 + targetE) / (1 - targetE);
    const ratioRel = Math.abs(marsMetrics.aphelionPerihelionRatio - expectedRatio) / expectedRatio;
    expect(ratioRel).toBeLessThan(0.04);
    // Energy drift reused (global) — ensure under 0.5%
    expect(marsMetrics.energyDriftFraction).toBeLessThan(0.005);
  });
});
