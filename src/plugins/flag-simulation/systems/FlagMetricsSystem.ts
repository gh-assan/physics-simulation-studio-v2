import { EVT_RUNTIME_PERF_STATS } from "@core/runtimeEvents";
import { System } from "@core/System";
import type { World } from "@core/World";
import type { FlagClothPhysicsAdapter } from "../physics/FlagClothPhysicsAdapter";

/**
 * FlagMetricsSystem
 *
 * Samples cloth simulation metrics and publishes to event bus.
 *
 * Responsibilities:
 * - Track frame count for sampling interval
 * - Collect metrics from cloth adapter (vertex count, constraints, kinetic energy)
 * - Publish EVT_RUNTIME_PERF_STATS with enriched cloth metrics
 *
 * Following the pattern of MetricsSamplerSystem from RigidBodyPlugin.
 */
export interface FlagMetricsSystemOptions {
  sampleEvery?: number;
}

export class FlagMetricsSystem extends System {
  private frameCounter = 0;
  private readonly sampleEvery: number;
  private pendingEnrich = false;
  private adapter: FlagClothPhysicsAdapter | null = null;

  constructor(
    private world: World,
    private plugin: any,
    private eventBus: any,
    options: FlagMetricsSystemOptions = {}
  ) {
    super();
    this.sampleEvery = options.sampleEvery ?? 30;

    // Subscribe to perf stats immediately in constructor
    // This ensures subscription is registered before any emits happen
    if (this.eventBus) {
      this.eventBus.subscribe(EVT_RUNTIME_PERF_STATS as any, (payload: any) => {
        if (!this.pendingEnrich || !this.adapter) return;

        // Get metrics from adapter
        const metrics = this.adapter!.getMetrics();

        // Enrich payload with cloth metrics
        payload.clothVertexCount = metrics.vertexCount;
        payload.clothConstraintCount = metrics.constraintCount;
        payload.clothKineticEnergy = metrics.kineticEnergy;
        payload.clothPinnedCount = metrics.pinnedCount;

        this.pendingEnrich = false;
      });
    }
  }

  getName(): string {
    return "FlagMetricsSystem";
  }

  /**
   * Arrow function property for conformity with test expectations.
   * Ensures execute() is own property (hasOwnProperty check passes).
   */
  execute = (_entities: any[], _delta: number): void => {
    const meta = this.plugin.__internalClothMeta;
    if (!meta) return; // Cloth not initialized yet

    // Lazy-initialize adapter on first run
    if (!this.adapter) {
      const { FlagClothPhysicsAdapter } = require("../physics/FlagClothPhysicsAdapter");
      this.adapter = new FlagClothPhysicsAdapter(meta);
    }

    // Track frame count for sampling
    this.frameCounter++;
    if (this.frameCounter >= this.sampleEvery) {
      this.frameCounter = 0;
      // Mark pending enrichment - next perf stats event will be enriched
      this.pendingEnrich = true;
    }
  };
}
