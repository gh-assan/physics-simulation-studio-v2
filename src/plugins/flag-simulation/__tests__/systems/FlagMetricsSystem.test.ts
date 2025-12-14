/**
 * Test: Flag Metrics System
 * Verifies metrics collection and event bus enrichment for cloth simulation
 * Task 4: Implement Metrics System - telemetry for diagnostics
 */

import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { EVT_RUNTIME_PERF_STATS } from "@core/runtimeEvents";
import { FlagSimulationPlugin } from "../../index";

describe("FlagMetricsSystem", () => {
  it("should enrich perf stats event with cloth metrics", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Initialize cloth
    await harness.tick(16);

    const eventBus: ApplicationEventBus = plugin.eventBus;
    expect(eventBus).toBeDefined();

    // Track enriched events
    const enrichedEvents: any[] = [];
    eventBus.subscribe(EVT_RUNTIME_PERF_STATS as any, (payload: any) => {
      if (payload.clothVertexCount !== undefined) {
        enrichedEvents.push(payload);
      }
    });

    // Tick enough to trigger sampling (default 30 frames)
    for (let i = 0; i < 35; i++) {
      await harness.tick(16);
    }

    // Now manually emit perf stats to trigger enrichment
    eventBus.publish(EVT_RUNTIME_PERF_STATS, {
      fps: 60,
      frameTime: 0.016,
      totalFrames: 100,
    });

    // Should have at least one enriched event
    expect(enrichedEvents.length).toBeGreaterThan(0);
    const event = enrichedEvents[0];
    expect(event.clothVertexCount).toBeDefined();
    expect(event.fps).toBe(60); // Perf stats preserved
  });

  it("should include all cloth metrics in enriched payload", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    const meta = plugin.__internalClothMeta;
    const eventBus: ApplicationEventBus = plugin.eventBus;

    // Trigger sampling by ticking
    for (let i = 0; i < 35; i++) {
      await harness.tick(16);
    }

    // Manually emit perf stats to trigger enrichment
    const testPayload: any = {
      fps: 60,
      frameTime: 0.016,
      totalFrames: 100,
    };
    eventBus.publish(EVT_RUNTIME_PERF_STATS, testPayload);

    // Verify enrichment happened
    expect(testPayload.clothVertexCount).toBe(meta.vertexCount);
    expect(testPayload.clothConstraintCount).toBe((meta.structuralConstraints?.length ?? 0) + (meta.shearConstraints?.length ?? 0) + (meta.bendConstraints?.length ?? 0));
    expect(testPayload.clothKineticEnergy).toBeDefined();
    expect(typeof testPayload.clothKineticEnergy).toBe("number");
    expect(testPayload.clothPinnedCount).toBeDefined();
    // Original stats preserved
    expect(testPayload.fps).toBe(60);
    expect(testPayload.frameTime).toBe(0.016);
  });

  it("should track vertex count correctly", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    const meta = plugin.__internalClothMeta;
    const expectedVertexCount = meta.vertexCount;
    const eventBus: ApplicationEventBus = plugin.eventBus;

    // Trigger sampling
    for (let i = 0; i < 35; i++) {
      await harness.tick(16);
    }

    // Emit and check enrichment
    const payload: any = { fps: 60, frameTime: 0.016, totalFrames: 100 };
    eventBus.publish(EVT_RUNTIME_PERF_STATS, payload);

    expect(payload.clothVertexCount).toBe(expectedVertexCount);
  });

  it("should track constraint count correctly", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    const meta = plugin.__internalClothMeta;
    const expectedConstraintCount = (meta.structuralConstraints?.length ?? 0) + (meta.shearConstraints?.length ?? 0) + (meta.bendConstraints?.length ?? 0);
    const eventBus: ApplicationEventBus = plugin.eventBus;

    // Trigger sampling
    for (let i = 0; i < 35; i++) {
      await harness.tick(16);
    }

    // Emit and check enrichment
    const payload: any = { fps: 60, frameTime: 0.016, totalFrames: 100 };
    eventBus.publish(EVT_RUNTIME_PERF_STATS, payload);

    expect(payload.clothConstraintCount).toBe(expectedConstraintCount);
  });

  it("should capture kinetic energy metrics", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    const eventBus: ApplicationEventBus = plugin.eventBus;
    const energyReadings: number[] = [];

    eventBus.subscribe(EVT_RUNTIME_PERF_STATS as any, (payload: any) => {
      if (typeof payload.clothKineticEnergy === "number") {
        energyReadings.push(payload.clothKineticEnergy);
      }
    });

    // Trigger multiple samplings
    for (let i = 0; i < 70; i++) {
      await harness.tick(16);
    }

    // Emit perf stats multiple times to capture energy at different points
    for (let i = 0; i < 3; i++) {
      eventBus.publish(EVT_RUNTIME_PERF_STATS, {
        fps: 60,
        frameTime: 0.016,
        totalFrames: 100 + i,
      });
    }

    // Should have captured energy readings
    expect(energyReadings.length).toBeGreaterThan(0);
    // Energy should be non-negative
    expect(energyReadings.every((e) => e >= 0)).toBe(true);
  });

  it("should respect configurable sample interval", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    const eventBus: ApplicationEventBus = plugin.eventBus;
    let enrichmentCount = 0;

    eventBus.subscribe(EVT_RUNTIME_PERF_STATS as any, (payload: any) => {
      if (payload.clothVertexCount !== undefined) {
        enrichmentCount++;
      }
    });

    // Trigger enough ticks to hit multiple sampling intervals
    // Default sampleEvery=30, so:
    // ticks 1-30: frame counter reaches 30, sets pendingEnrich=true
    // tick 31+: when event fires, enrichment happens and pendingEnrich=false
    // ticks 32-61: frame counter counts to 30 again, sets pendingEnrich=true
    // etc.
    for (let i = 0; i < 70; i++) {
      await harness.tick(16);
    }

    // Manually emit multiple perf stat events
    // First should not enrich (pendingEnrich=false initially)
    // After 30 frame ticks, next one should enrich
    for (let i = 0; i < 3; i++) {
      eventBus.publish(EVT_RUNTIME_PERF_STATS, {
        fps: 60,
        frameTime: 0.016,
        totalFrames: 100 + i,
      });
    }

    // Should have some enrichments
    expect(enrichmentCount).toBeGreaterThan(0);
  });

  it("should expose metrics through adapter", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);

    // The adapter should provide getMetrics() method
    const meta = plugin.__internalClothMeta;
    const { FlagClothPhysicsAdapter } = require("../../physics/FlagClothPhysicsAdapter");
    const adapter = new FlagClothPhysicsAdapter(meta);

    const metrics = adapter.getMetrics();
    expect(metrics).toBeDefined();
    expect(metrics.vertexCount).toBeGreaterThan(0);
    expect(metrics.constraintCount).toBeGreaterThan(0);
    expect(metrics.kineticEnergy).toBeDefined();
    expect(metrics.pinnedCount).toBeDefined();
  });
});
