/**
 * orbitTestSupport.ts
 * Shared minimal harness utilities for Solar System plugin tests to reduce duplication.
 */
import { createServiceBag, loadPluginCtor } from "./testUtils";

export interface OrbitTestHarness {
  plugin: any;
  // Using any for loop type to avoid tight coupling / priority undefined issues in test context
  loop: any;
}

export function createOrbitTestHarness(): OrbitTestHarness {
  const Plugin = loadPluginCtor();
  const { bag, scheduler } = createServiceBag();
  const plugin = new Plugin();
  plugin.registerWithServices?.(bag);
  // Task29 follow-up: ensure plugin is active so simulation ticks advance in orbital tests
  if (typeof plugin.setActive === "function") {
    plugin.setActive(true);
  }
  const loop = scheduler.register.mock.calls[0][0];
  return { plugin, loop };
}

export const SECONDS_PER_YEAR = 365.25 * 24 * 3600;
export const ONE_HOUR = 60 * 60;

export function simulateForYear(plugin: any, loop: any, overshootFactor = 1.05) {
  const target = SECONDS_PER_YEAR * overshootFactor;
  let sim = 0;
  while (sim < target) {
    loop.tick(ONE_HOUR);
    sim += ONE_HOUR;
  }
}
