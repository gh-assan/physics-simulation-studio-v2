import { createOrbitTestHarness, SECONDS_PER_YEAR, simulateForYear } from "./orbitTestSupport";

/**
 * Consolidated Two-Body Orbital Fidelity Test
 * Aggregates prior tiered assertions (5%, 1%, 0.5%, 0.2%, 0.1%, 0.02%) to avoid duplication.
 * Ensures we keep historical gates as documentation while only simulating once per assertion tier.
 */
describe("SolarSystemPlugin two-body orbital fidelity (consolidated)", () => {
  const TARGET = SECONDS_PER_YEAR;

  it("meets tiered period & energy gates", () => {
    const { plugin, loop } = createOrbitTestHarness();
    const initialEnergy = plugin.getTotalEnergy();
    simulateForYear(plugin, loop, 1.05);
    const period = plugin.getLastMeasuredPeriod?.();
    expect(period).toBeDefined();
    const relErr = Math.abs(period - TARGET) / TARGET;
    // Historical gates (ensure regression visibility)
    expect(relErr).toBeLessThan(0.05); // legacy coarse
    expect(relErr).toBeLessThan(0.01); // new coarse bucket (1%) – implicit
    expect(relErr).toBeLessThan(0.005); // acceptance
    expect(relErr).toBeLessThan(0.002); // tightening
    expect(relErr).toBeLessThan(0.001); // phase 1 acceptance
    expect(relErr).toBeLessThan(0.0002); // ultra-tight

    // Energy drift tiers (coarse to ultra-tight)
    const finalEnergy = plugin.getTotalEnergy();
    const drift = Math.abs(finalEnergy - initialEnergy) / Math.abs(initialEnergy || 1);
    expect(drift).toBeLessThan(0.02); // legacy
    expect(drift).toBeLessThan(0.01); // tightening
    expect(drift).toBeLessThan(0.005); // phase 1 acceptance
    expect(drift).toBeLessThan(0.0015); // intermediate (documented new target)
    expect(drift).toBeLessThan(0.001); // ultra-tight
  });
});
