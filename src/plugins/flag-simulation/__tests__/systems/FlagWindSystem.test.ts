/**
 * Test: Flag Wind System
 * Verifies temporally-coherent wind patterns with gusts and directional variation
 * Task 6: Wind Simulation Enhancement - more realistic wind dynamics
 */

import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { FlagSimulationPlugin } from "../../index";

describe("FlagWindSystem", () => {
  it("should initialize with smooth base wind pattern", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    const meta = plugin.__internalClothMeta;
    expect(meta.__windPattern).toBeDefined();
    const pattern = meta.__windPattern;
    expect(pattern.baseDirection).toBeDefined();
    expect(typeof pattern.baseDirection).toBe("number");
    expect(pattern.baseSpeed).toBeDefined();
    expect(typeof pattern.baseSpeed).toBe("number");
    expect(pattern.gustFactor).toBeDefined();
  });

  it("should track wind direction changes over time", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    const meta = plugin.__internalClothMeta;
    const initialDirection = meta.__windPattern.baseDirection;

    // Run many frames to accumulate direction change
    for (let i = 0; i < 200; i++) {
      await harness.tick(16);
    }

    const finalDirection = meta.__windPattern.baseDirection;

    // Direction should have changed (gradually drifting)
    // Allow for wrap-around (e.g., 2π becomes 0)
    const directionDiff = Math.abs(finalDirection - initialDirection);
    const wrapped = directionDiff > Math.PI ? Math.PI * 2 - directionDiff : directionDiff;

    // With 200 frames at ~0.005 rad/frame, expect ~1 radian change
    expect(wrapped).toBeGreaterThan(0.1); // At least some change
    expect(wrapped).toBeLessThan(Math.PI); // But not more than π
  });

  it("should interpolate wind speed smoothly toward metadata windSpeed", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    const meta = plugin.__internalClothMeta;
    const initialSpeed = meta.__windPattern.baseSpeed;

    // Change metadata wind speed
    meta.windSpeed = 20.0;

    // Run frames for interpolation
    for (let i = 0; i < 150; i++) {
      await harness.tick(16);
    }

    const finalSpeed = meta.__windPattern.baseSpeed;

    // Should have moved toward new speed (20.0)
    expect(Math.abs(finalSpeed - 20.0)).toBeLessThan(3.0); // Close to target
    expect(finalSpeed).not.toBe(initialSpeed); // Has changed
  });

  it("should generate wind gusts with configurable probability", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    const meta = plugin.__internalClothMeta;
    let maxGustFactor = 0;

    // Run many frames and track peak gust factor
    for (let i = 0; i < 500; i++) {
      await harness.tick(16);
      if (meta.__windPattern.gustFactor > maxGustFactor) {
        maxGustFactor = meta.__windPattern.gustFactor;
      }
    }

    // With 500 frames and ~2% gust chance, should see some gusts
    // Each gust scales up to (gustStrength - 1), typically 1.0 (double speed)
    expect(maxGustFactor).toBeGreaterThan(0); // At least one gust occurred
    expect(maxGustFactor).toBeLessThanOrEqual(1.0); // Within default gustStrength
  });

  it("should return directional wind vector based on pattern", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    // Access wind system through plugin's systems
    const systems = (plugin as any).systems || [];
    const windSystem = systems.find((s: any) => s.getName?.() === "FlagWindSystem");

    expect(windSystem).toBeDefined();

    // Get wind vector for a vertex
    const windVector = windSystem?.getWindVector?.(5, 0.016);
    expect(windVector).toBeDefined();
    expect(windVector).toHaveLength(3);

    // Should be a reasonable vector
    const [wx, wy, wz] = windVector as [number, number, number];
    expect(typeof wx).toBe("number");
    expect(typeof wy).toBe("number"); // Should be 0 (wind in XZ plane)
    expect(typeof wz).toBe("number");
    expect(wy).toBe(0); // Y component should always be 0 (wind in horizontal plane)

    // Wind magnitude should correlate with wind speed
    const magnitude = Math.sqrt(wx * wx + wz * wz);
    expect(magnitude).toBeGreaterThan(0);
  });

  it("should keep wind direction normalized (0-2π)", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    const meta = plugin.__internalClothMeta;

    // Run many frames to accumulate direction
    for (let i = 0; i < 1000; i++) {
      await harness.tick(16);
    }

    const direction = meta.__windPattern.baseDirection;

    // Direction should wrap around to [0, 2π)
    expect(direction).toBeGreaterThanOrEqual(0);
    expect(direction).toBeLessThan(Math.PI * 2);
  });

  it("should ensure wind vector components are finite", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    const systems = (plugin as any).systems || [];
    const windSystem = systems.find((s: any) => s.getName?.() === "FlagWindSystem");

    expect(windSystem).toBeDefined();

    // Sample wind vectors across many frames and vertices
    for (let frame = 0; frame < 100; frame++) {
      await harness.tick(16);

      for (let vertex = 0; vertex < 10; vertex++) {
        const [wx, wy, wz] = windSystem?.getWindVector?.(vertex, 0.016) as [number, number, number];

        expect(Number.isFinite(wx)).toBe(true);
        expect(Number.isFinite(wy)).toBe(true);
        expect(Number.isFinite(wz)).toBe(true);
      }
    }
  });

  it("should provide consistent wind pattern telemetry", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    const systems = (plugin as any).systems || [];
    const windSystem = systems.find((s: any) => s.getName?.() === "FlagWindSystem");

    expect(windSystem).toBeDefined();

    // Get pattern through telemetry method
    const pattern = windSystem?.getWindPattern?.();
    expect(pattern).toBeDefined();
    expect(pattern.baseDirection).toBeDefined();
    expect(pattern.baseSpeed).toBeDefined();
    expect(pattern.gustFactor).toBeDefined();
    expect(pattern.timeSinceGust).toBeDefined();
  });
});
