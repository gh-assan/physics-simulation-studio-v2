import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { getLogger } from "@core/SharedLogger";
import { System } from "@core/System";
import { World } from "@core/World";
import { CelestialBody, GravitationalBody, Position, Velocity } from "@plugins/solar-system/components";
import { SolarSystemPhysicsAdapter } from "@plugins/solar-system/physics/SolarSystemPhysicsAdapter";

/**
 * SolarSystemPhysicsSystem
 *
 * Main physics system for solar system simulation.
 * Manages the physics adapter and synchronizes ECS component state
 * with the underlying SolarSystemEngine.
 *
 * Responsibilities:
 * - Initialize physics adapter with entities that have required components
 * - Step physics simulation
 * - Sync physics results back to ECS components
 * - Handle entity additions/removals
 */
export class SolarSystemPhysicsSystem extends System {
  private initialized = false;
  private lastEntityCount = 0;
  private logger = getLogger();
  private mutualGravity = true;

  constructor(
    private world: World,
    private adapter: SolarSystemPhysicsAdapter,
    private eventBus?: ApplicationEventBus,
    private getTimeScale?: () => number
  ) {
    super();
  }

  /**
   * System execution - called each frame
   */
  execute = (_entities: any[], deltaTime: number): void => {
    let dtSeconds = (deltaTime || 0) / 1000;

    // Apply time scaling if available
    if (this.getTimeScale) {
      dtSeconds *= this.getTimeScale();
    }

    // Initialize adapter if needed or if entity count changed
    this.ensureAdapterInitialized();

    // Skip physics if no time passed or adapter not ready
    if (dtSeconds <= 0 || !this.adapter.isInitialized()) {
      return;
    }

    try {
      // Step physics simulation
      this.adapter.step(dtSeconds);

      // Sync physics results back to ECS components
      this.adapter.syncToComponents();

      // Physics step completed successfully
      // TODO Phase 4: Add solar system specific events if needed
    } catch (error) {
      this.logger.warn?.("SolarSystemPhysicsSystem: Physics step failed", error);
      // Don't rethrow - allow system to continue operating
    }
  };

  /**
   * Ensure physics adapter is initialized with current entities
   */
  private ensureAdapterInitialized(): void {
    const entities = this.world.getEntities();
    const relevantEntities = entities.filter((entity) => this.hasRequiredComponents(entity));
    const currentEntityCount = relevantEntities.length;

    // Reinitialize if first time or entity count changed
    if (!this.initialized || currentEntityCount !== this.lastEntityCount) {
      if (relevantEntities.length > 0) {
        try {
          this.adapter = new SolarSystemPhysicsAdapter({ mutualGravity: this.mutualGravity });
          this.adapter.initializeFromEntities(relevantEntities);
          this.initialized = true;
          this.lastEntityCount = currentEntityCount;

          // Adapter initialized successfully
          // TODO Phase 4: Add initialization events if needed
        } catch (error) {
          this.logger.warn?.("SolarSystemPhysicsSystem: Failed to initialize adapter", error);
          this.initialized = false;
        }
      } else {
        this.initialized = false;
        this.lastEntityCount = 0;
      }
    }
  }

  /**
   * Check if entity has all required components for physics simulation
   */
  private hasRequiredComponents(entity: any): boolean {
    return entity.hasComponent?.(CelestialBody as any) && entity.hasComponent?.(Position as any) && entity.hasComponent?.(Velocity as any) && entity.hasComponent?.(GravitationalBody as any);
  }

  /**
   * Get current physics metrics for debugging/monitoring
   */
  public getPhysicsMetrics() {
    if (!this.adapter.isInitialized()) {
      return null;
    }

    return {
      totalEnergy: this.adapter.getTotalEnergy(),
      simulationTime: this.adapter.getSimulationTime(),
      bodyCount: this.adapter.getBodies().length,
      lastMeasuredPeriod: this.adapter.getLastMeasuredPeriod(),
    };
  }

  /**
   * Get last measured period for specific body
   */
  public getLastMeasuredPeriodFor(bodyName: string): number | null {
    return this.adapter.getLastMeasuredPeriodFor(bodyName);
  }

  /**
   * Manual trigger for adapter reinitialization (useful for tests)
   */
  public reinitializeAdapter(): void {
    this.initialized = false;
    this.lastEntityCount = -1; // Force reinit
    this.ensureAdapterInitialized();
  }

  /**
   * Check if system is properly initialized
   */
  public isInitialized(): boolean {
    return this.initialized && this.adapter.isInitialized();
  }

  /** Update mutual gravity mode and force reinitialization */
  public setMutualGravity(enabled: boolean): void {
    this.mutualGravity = !!enabled;
    this.initialized = false;
    this.lastEntityCount = -1;
    this.ensureAdapterInitialized();
  }
}
