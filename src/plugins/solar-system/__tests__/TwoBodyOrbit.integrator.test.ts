import { createServiceBag, loadPluginCtor } from "./testUtils";

/**
 * RED PHASE TEST (will fail initially)
 * Validates a simple two-body (Sun-Earth) circular orbit approximation using the plugin's
 * runtime loop tick integration. We assume Phase 1 provides a velocity verlet integrator.
 */

describe("SolarSystemPlugin two-body orbital mechanics", () => {
  function setupPlugin() {
    const SolarSystemPlugin = loadPluginCtor();
    const { bag, scheduler } = createServiceBag();
    const plugin = new SolarSystemPlugin();
    plugin.registerWithServices?.(bag);
    const loop = scheduler.register.mock.calls[0][0];
    return { plugin, loop };
  }

  it("approximates one year orbital period within 5%", () => {
    const { plugin, loop } = setupPlugin();
    const dt = 60 * 60; // 1 hour steps
    const targetSeconds = 365.25 * 24 * 3600;
    let simulated = 0;
    while (simulated < targetSeconds) {
      loop.tick(dt);
      simulated += dt;
    }
    const period = (plugin as any).getLastMeasuredPeriod?.();
    // Expect function to exist and produce value within 5%
    expect(period).toBeDefined();
    const relErr = Math.abs(period - targetSeconds) / targetSeconds;
    expect(relErr).toBeLessThan(0.05); // 5% RED tolerance
  });

  it("conserves total energy within 2% over one year", () => {
    const { plugin, loop } = setupPlugin();
    const dt = 60 * 60;
    const targetSeconds = 365.25 * 24 * 3600;
    const initial = (plugin as any).getTotalEnergy();
    let simulated = 0;
    while (simulated < targetSeconds) {
      loop.tick(dt);
      simulated += dt;
    }
    const finalE = (plugin as any).getTotalEnergy();
    const drift = Math.abs(finalE - initial) / Math.abs(initial || 1);
    expect(drift).toBeLessThan(0.02); // 2% initial gate (will tighten later)
  });
});
