import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { BaseSystem } from "@core/plugin-helpers/systems";
import { EVT_RUNTIME_PERF_STATS } from "@core/runtimeEvents";
import { World } from "@core/World";
import { CelestialBody } from "@plugins/solar-system/components";
import { SolarSystemPhysicsAdapter } from "@plugins/solar-system/physics/SolarSystemPhysicsAdapter";

export interface SolarSystemMetricsOptions {
  sampleEvery?: number;
}

/**
 * SolarSystemMetricsSystem
 *
 * Collects and reports metrics specific to solar system simulation.
 * Integrates with the runtime performance stats system.
 *
 * Responsibilities:
 * - Sample physics metrics (energy, orbital periods)
 * - Count celestial bodies by type
 * - Track simulation stability
 * - Enrich runtime performance events with solar system data
 */
export class SolarSystemMetricsSystem extends BaseSystem {
  private frameCounter = 0;
  private readonly sampleEvery: number;
  private pendingEnrich = false;
  private subscribed = false;
  private lastMetrics: any = null;

  constructor(
    world: World,
    private eventBus: ApplicationEventBus,
    private physicsAdapter: SolarSystemPhysicsAdapter,
    options: SolarSystemMetricsOptions = {}
  ) {
    super(world);
    this.sampleEvery = options.sampleEvery ?? 30; // Sample every 30 frames (~0.5s at 60fps)
  }

  protected shouldProcessEntity(entity: Entity): boolean {
    return entity.hasComponent?.(CelestialBody as any);
  }

  protected onBeforeProcess(_dtSeconds: number): void {
    this.frameCounter++;
    if (this.frameCounter >= this.sampleEvery) {
      this.frameCounter = 0;
      this.prepareEnrichment();
    }
  }

  protected processEntities(entities: Entity[], _dtSeconds: number): void {
    // Entities are counted during enrichment, no per-frame processing needed
    // The actual enrichment happens when the event is published
  }

  /**
   * Prepare to enrich the next runtime performance event
   */
  private prepareEnrichment(): void {
    if (this.pendingEnrich) return; // Already waiting

    // Ensure we're subscribed to runtime events
    if (!this.subscribed) {
      this.eventBus.subscribe(EVT_RUNTIME_PERF_STATS as any, (data: any) => {
        if (this.pendingEnrich) {
          this.enrichPerfStats(data);
          this.pendingEnrich = false;
        }
      });
      this.subscribed = true;
    }

    // Sample current metrics
    this.lastMetrics = this.sampleMetrics();
    this.pendingEnrich = true;
  }

  /**
   * Sample current solar system metrics
   */
  private sampleMetrics() {
    const entities = this.world.getEntities();
    const celestialBodies = entities.filter((e) => this.shouldProcessEntity(e));

    // Count bodies by type
    const bodyCounts = {
      stars: 0,
      planets: 0,
      moons: 0,
      asteroids: 0,
      total: celestialBodies.length,
    };

    for (const entity of celestialBodies) {
      const celestial = entity.getComponent?.(CelestialBody as any) as CelestialBody;
      if (celestial) {
        switch (celestial.bodyType) {
          case "star":
            bodyCounts.stars++;
            break;
          case "planet":
            bodyCounts.planets++;
            break;
          case "moon":
            bodyCounts.moons++;
            break;
          case "asteroid":
            bodyCounts.asteroids++;
            break;
        }
      }
    }

    // Get physics metrics if available
    const physicsMetrics = this.physicsAdapter.isInitialized()
      ? {
          totalEnergy: this.physicsAdapter.getTotalEnergy(),
          simulationTime: this.physicsAdapter.getSimulationTime(),
          lastMeasuredPeriod: this.physicsAdapter.getLastMeasuredPeriod(),
          bodyCount: this.physicsAdapter.getBodies().length,
        }
      : null;

    return {
      celestialBodies: bodyCounts,
      physics: physicsMetrics,
      timestamp: Date.now(),
    };
  }

  /**
   * Enrich runtime performance stats with solar system metrics
   */
  private enrichPerfStats(data: any): void {
    if (!this.lastMetrics) return;

    // Add solar system section to performance stats
    data.solarSystem = {
      ...this.lastMetrics,
      adapterInitialized: this.physicsAdapter.isInitialized(),
    };
  }

  /**
   * Get current metrics snapshot
   */
  public getCurrentMetrics() {
    return this.sampleMetrics();
  }

  /**
   * Get energy conservation ratio (current/initial)
   */
  public getEnergyConservationRatio(): number | null {
    if (!this.physicsAdapter.isInitialized()) return null;

    // TODO: Track initial energy for comparison with current energy
    // const currentEnergy = this.physicsAdapter.getTotalEnergy();
    // For now, return 1.0 as placeholder
    return 1.0;
  }

  /**
   * Get orbital stability metrics
   */
  public getOrbitalStabilityMetrics(): any {
    if (!this.physicsAdapter.isInitialized()) return null;

    const bodies = this.physicsAdapter.getBodies();
    const metrics: any = {
      totalBodies: bodies.length,
      measuredPeriods: {},
    };

    // Collect period measurements for each body
    for (const body of bodies) {
      if (body.name) {
        const period = this.physicsAdapter.getLastMeasuredPeriodFor(body.name);
        if (period !== null) {
          metrics.measuredPeriods[body.name] = period;
        }
      }
    }

    return metrics;
  }
}
