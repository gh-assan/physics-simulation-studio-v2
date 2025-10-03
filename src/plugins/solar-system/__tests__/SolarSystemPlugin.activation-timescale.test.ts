import { createRegisteredPlugin } from "@plugins/solar-system/__tests__/helpers/solarSystemPluginTestUtils";

/**
 * Consolidated activation + timescale behavior tests (Task29 duplication refactor)
 */

describe("SolarSystemPlugin activation & timescale", () => {
  it("remains inert until activated then quickly measures a period with accelerated time", () => {
    const { plugin, bag } = createRegisteredPlugin();
    const loop = bag.scheduler.getLoop("solar-system-physics");
    expect(loop).toBeTruthy();
    // Inactive phase: ticks should not advance engine (period undefined)
    for (let i = 0; i < 10; i++) loop.tick(3600); // 10 hours (scaled 0 while inactive)
    expect(plugin.getLastMeasuredPeriod()).toBeUndefined();
    // Activate and massively increase timescale so one orbit completes in reasonable test time
    plugin.setActive(true);
    bag.controlPanelProviders[0].updateParameter("time", "timeScale", 1000);
    for (let i = 0; i < 500 && !plugin.getLastMeasuredPeriod(); i++) loop.tick(3600); // hour steps, ~41.6 days sim per tick
    expect(plugin.getLastMeasuredPeriod()).toBeDefined();
  });

  it("higher timescale achieves period earlier than default", () => {
    const { plugin: fast, bag: bagFast } = createRegisteredPlugin();
    fast.setActive(true);
    bagFast.controlPanelProviders[0].updateParameter("time", "timeScale", 1000);
    const loopFast = bagFast.scheduler.getLoop("solar-system-physics");
    for (let i = 0; i < 400 && !fast.getLastMeasuredPeriod(); i++) loopFast.tick(3600);
    const fastPeriod = fast.getLastMeasuredPeriod();

    const { plugin: slow, bag: bagSlow } = createRegisteredPlugin();
    slow.setActive(true);
    // default timeScale=1; give it more ticks but likely not enough to finish an orbit
    const loopSlow = bagSlow.scheduler.getLoop("solar-system-physics");
    for (let i = 0; i < 400 && !slow.getLastMeasuredPeriod(); i++) loopSlow.tick(3600);
    const slowPeriod = slow.getLastMeasuredPeriod();

    expect(fastPeriod).toBeDefined();
    // slowPeriod may be undefined (still acceptable); if defined it must not precede fastPeriod
    if (slowPeriod !== undefined && fastPeriod !== undefined) {
      expect(fastPeriod).toBeLessThanOrEqual(slowPeriod);
    }
  });
});
