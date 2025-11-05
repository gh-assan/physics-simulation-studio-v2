import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { BaseSystem } from "@core/plugin-helpers/systems";
import { EVT_PHYSICS_DEBUG } from "@core/runtimeEvents";
import { World } from "@core/World";
import { CelestialBody, Position, Velocity } from "@plugins/solar-system/components";

/**
 * CelestialDebugSystem
 *
 * Debug system for solar system entities.
 * Provides debugging information and overlays for celestial bodies.
 *
 * Responsibilities:
 * - Track debug overlay counts for celestial bodies
 * - Emit debug events for visualization
 * - Monitor orbital paths and trajectories
 */
export class CelestialDebugSystem extends BaseSystem {
  public lastOverlayCount = 0; // Exposed for tests
  private previousActive = false;

  constructor(
    world: World,
    private eventBus: ApplicationEventBus
  ) {
    super(world);
    // Self-subscribe to debug events (if eventBus supports it)
    if (this.eventBus && typeof this.eventBus.subscribe === "function") {
      this.eventBus.subscribe(EVT_PHYSICS_DEBUG as any, () => {
        // TODO Phase 4: Handle debug toggle events
      });
    }
  }

  protected shouldProcessEntity(entity: Entity): boolean {
    return entity.hasComponent?.(CelestialBody as any) && entity.hasComponent?.(Position as any) && entity.hasComponent?.(Velocity as any);
  }

  protected onBeforeProcess(_dtSeconds: number): void {
    // Check if any entities will be processed
    const allEntities = this.world.getEntities();
    if (!allEntities || allEntities.length === 0) {
      this.handleDeactivation();
      return;
    }

    const hasActive = allEntities.some((e) => this.shouldProcessEntity(e));
    if (!hasActive) {
      this.handleDeactivation();
    }
  }

  protected processEntities(entities: Entity[], _dtSeconds: number): void {
    const overlayCount = entities.length;
    this.lastOverlayCount = overlayCount;

    // Handle activation if this is first frame with entities
    if (!this.previousActive) {
      this.handleActivation();
    }

    this.previousActive = true;

    // TODO Phase 4: Add actual debug visualization logic
    // - Velocity vectors
    // - Orbital paths
    // - Gravitational field indicators
    // - Energy/momentum displays
  }

  /**
   * Check if entity has celestial components for debugging
   * (kept for backwards compatibility with getDebugInfo)
   */
  private hasCelestialComponents(entity: any): boolean {
    return this.shouldProcessEntity(entity);
  }

  /**
   * Handle debug system activation
   */
  private handleActivation(): void {
    // TODO Phase 4: Initialize debug visualization
  }

  /**
   * Handle debug system deactivation
   */
  private handleDeactivation(): void {
    if (this.previousActive) {
      this.lastOverlayCount = 0;
      this.previousActive = false;
      // TODO Phase 4: Clean up debug visualization
    }
  }

  /**
   * Get debug information for celestial bodies
   */
  public getDebugInfo() {
    const entities = this.world.getEntities();
    const debugInfo: any[] = [];

    for (const entity of entities) {
      if (this.hasCelestialComponents(entity)) {
        const celestial = entity.getComponent?.(CelestialBody as any) as CelestialBody;
        const position = entity.getComponent?.(Position as any) as Position;
        const velocity = entity.getComponent?.(Velocity as any) as Velocity;

        if (celestial && position && velocity) {
          debugInfo.push({
            entityId: entity.id,
            name: celestial.name,
            bodyType: celestial.bodyType,
            mass: celestial.mass,
            position: { x: position.x, y: position.y, z: position.z },
            velocity: {
              linear: { x: velocity.linearX, y: velocity.linearY, z: velocity.linearZ },
              angular: { x: velocity.angularX, y: velocity.angularY, z: velocity.angularZ },
            },
          });
        }
      }
    }

    return {
      overlayCount: this.lastOverlayCount,
      bodies: debugInfo,
      isActive: this.previousActive,
    };
  }
}
