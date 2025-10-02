import { createOrbitTestHarness, ONE_HOUR, SECONDS_PER_YEAR } from "./orbitTestSupport";

/**
 * ECCENTRIC ORBIT STRESS TEST (RED)
 * Introduces non-zero eccentricity (~0.05) and asserts:
 *  - Derived eccentricity within 5% of target
 *  - Aphelion/perihelion ratio close to theoretical ( (1+e)/(1-e) ) within 3%
 *  - Pericenter precession negligible: successive perihelion angle shift < 0.005 rad
 *  - Energy drift < 0.2% over one orbital period (looser than circular ultra-tight)
 * This requires the engine to expose orbit metrics API (getLatestOrbitMetrics) which does not yet exist.
 */
describe("SolarSystemPlugin eccentric orbit stress", () => {
  it("maintains eccentric orbit characteristics", () => {
    const { plugin, loop } = createOrbitTestHarness();
    // Configure eccentric initial conditions if helper exists
    (plugin as any).__configureEccentricTestOrbit?.(0.05);
    // We will manipulate the internal engine state if helper exposed later; for now just run simulation.
    const dt = ONE_HOUR; // 1 hour tick
    const orbitalYear = SECONDS_PER_YEAR;
    let sim = 0;
    while (sim < orbitalYear * 1.2) {
      // run slightly longer for multiple perihelia
      loop.tick(dt);
      sim += dt;
    }
    const metrics = (plugin as any).getLatestOrbitMetrics?.();
    expect(metrics).toBeDefined(); // Will FAIL until implemented
    const targetE = 0.05;
    expect(Math.abs(metrics.eccentricity - targetE) / targetE).toBeLessThan(0.05);
    const expectedRatio = (1 + targetE) / (1 - targetE);
    expect(Math.abs(metrics.aphelionPerihelionRatio - expectedRatio) / expectedRatio).toBeLessThan(0.03);
    expect(metrics.pericenterPrecessionAbs).toBeLessThan(0.005);
    expect(metrics.energyDriftFraction).toBeLessThan(0.002); // 0.2%
  });
});
