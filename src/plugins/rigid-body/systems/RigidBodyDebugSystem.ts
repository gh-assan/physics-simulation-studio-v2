import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { BaseSystem } from "@core/plugin-helpers/systems";
import { EVT_PHYSICS_DEBUG } from "@core/runtimeEvents";
import { World } from "@core/World";
import { DebugFlags } from "../components/DebugFlags";
import { PhysicsBody } from "../components/PhysicsBody";
import { Position } from "../components/Position";

// Simple debug system: counts potential overlay primitives (e.g., velocity arrows) for entities.
// Does not create real Three.js objects (keeps plugin isolated and allocation-light).
export class RigidBodyDebugSystem extends BaseSystem {
  public lastOverlayCount = 0; // Exposed for tests
  private previousActive = false;

  constructor(
    world: World,
    private eventBus: ApplicationEventBus
  ) {
    super(world);
    // Self-subscribe so diagnostics snapshot lists this event even if no external listeners.
    this.eventBus.subscribe(EVT_PHYSICS_DEBUG as any, () => {});
  }

  protected shouldProcessEntity(entity: Entity): boolean {
    const flags = entity.getComponent(DebugFlags as any) as DebugFlags | undefined;
    if (!flags || !flags.showVelocity) {
      return false;
    }
    const pb = entity.getComponent(PhysicsBody as any) as PhysicsBody | undefined;
    const pos = entity.getComponent(Position as any) as Position | undefined;
    return pb !== undefined && pos !== undefined;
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
    this.previousActive = true;
    this.lastOverlayCount = entities.length; // One overlay per entity
    const payload = { overlays: entities.length };
    this.eventBus.publish(EVT_PHYSICS_DEBUG, payload as any);
  }

  private handleDeactivation() {
    if (this.previousActive) {
      // Simulate cleanup by resetting overlay count.
      this.lastOverlayCount = 0;
    }
    this.previousActive = false;
  }
}
