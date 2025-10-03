import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { EVT_PHYSICS_DEBUG } from "@core/runtimeEvents";
import { System } from "@core/System";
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
export class CelestialDebugSystem extends System {
  public lastOverlayCount = 0; // Exposed for tests
  private previousActive = false;

  constructor(
    private world: World,
    private eventBus: ApplicationEventBus
  ) {
    super();
    // Self-subscribe to debug events (if eventBus supports it)
    if (this.eventBus && typeof this.eventBus.subscribe === "function") {
      this.eventBus.subscribe(EVT_PHYSICS_DEBUG as any, () => {
        // TODO Phase 4: Handle debug toggle events
      });
    }
  }

  /**
   * System execution - called each frame
   */
  execute = (_entities: any[], _delta: number): void => {
    const entities = this.world.getEntities();
    if (!entities || entities.length === 0) {
      this.handleDeactivation();
      return;
    }

    let overlayCount = 0;
    let anyDebugActive = false;

    // Count entities that could show debug overlays
    for (const entity of entities) {
      if (this.hasCelestialComponents(entity)) {
        anyDebugActive = true;
        overlayCount++;

        // TODO Phase 4: Add actual debug visualization logic
        // - Velocity vectors
        // - Orbital paths
        // - Gravitational field indicators
        // - Energy/momentum displays
      }
    }

    this.lastOverlayCount = overlayCount;

    // Handle debug state changes
    if (anyDebugActive && !this.previousActive) {
      this.handleActivation();
    } else if (!anyDebugActive && this.previousActive) {
      this.handleDeactivation();
    }

    this.previousActive = anyDebugActive;
  };

  /**
   * Check if entity has celestial components for debugging
   */
  private hasCelestialComponents(entity: any): boolean {
    return entity.hasComponent?.(CelestialBody as any) && entity.hasComponent?.(Position as any) && entity.hasComponent?.(Velocity as any);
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
    this.lastOverlayCount = 0;
    // TODO Phase 4: Clean up debug visualization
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
