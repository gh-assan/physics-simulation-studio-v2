import { createOrbitTestHarness, ONE_HOUR, SECONDS_PER_YEAR } from "./orbitTestSupport";

/**
 * Multi-body orbital period RED test.
 * Introduces Mars (approx circular orbit) and asserts Earth & Mars periods each within 1% of target
 * (Mars ~686.98 days). This should FAIL until engine supports per-body period tracking and
 * plugin exposes a helper to initialize multi-body configuration.
 */

describe("SolarSystemPlugin multi-body orbital periods", () => {
  it("measures Earth and Mars orbital periods within 1%", () => {
    const { plugin, loop } = createOrbitTestHarness();
    // Initialize multi-body system (Sun, Earth, Mars) - helper not yet implemented
    (plugin as any).__initMultiBodySystem?.(); // expected to be undefined initially

    const marsYear = 686.98 * 24 * 3600; // seconds
    const earthYear = SECONDS_PER_YEAR;

    // Run simulation for > one Mars year so both periods can wrap
    let sim = 0;
    const total = marsYear * 1.05;
    while (sim < total) {
      loop.tick(ONE_HOUR);
      sim += ONE_HOUR;
    }

    const earthPeriod = (plugin as any).getLastMeasuredPeriod?.(); // legacy Earth-only (will be replaced)
    const marsPeriod = (plugin as any).getLastMeasuredPeriodFor?.("mars");

    // Expect future API to provide both; currently marsPeriod likely undefined causing failure.
    expect(earthPeriod).toBeDefined();
    expect(marsPeriod).toBeDefined(); // RED: will fail until implemented

    if (earthPeriod) {
      const relErrEarth = Math.abs(earthPeriod - earthYear) / earthYear;
      expect(relErrEarth).toBeLessThan(0.01);
    }
    if (marsPeriod) {
      const relErrMars = Math.abs(marsPeriod - marsYear) / marsYear;
      expect(relErrMars).toBeLessThan(0.01);
    }
  });
});
