import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { EVT_PHYSICS_DEBUG } from "@core/runtimeEvents";
import { System } from "@core/System";
import { World } from "@core/World";
import { DebugFlags } from "../components/DebugFlags";
import { PhysicsBody } from "../components/PhysicsBody";
import { Position } from "../components/Position";

// Simple debug system: counts potential overlay primitives (e.g., velocity arrows) for entities.
// Does not create real Three.js objects (keeps plugin isolated and allocation-light).
export class RigidBodyDebugSystem extends System {
  public lastOverlayCount = 0; // Exposed for tests
  private previousActive = false;

  constructor(
    private world: World,
    private eventBus: ApplicationEventBus
  ) {
    super();
    // Self-subscribe so diagnostics snapshot lists this event even if no external listeners.
    this.eventBus.subscribe(EVT_PHYSICS_DEBUG as any, () => {});
  }

  // Task 15 migration: instance-owned execute() enabling unified system loop contract
  execute = (_entities: any[], _delta: number): void => {
    const entities = this.world.getEntities();
    if (!entities || entities.length === 0) {
      this.handleDeactivation();
      return;
    }
    let overlayCount = 0;
    let anyFlagsActive = false;
    for (const e of entities) {
      const flags = e.getComponent(DebugFlags as any) as DebugFlags | undefined;
      if (!flags) continue;
      if (flags.showVelocity) {
        anyFlagsActive = true;
        const pb = e.getComponent(PhysicsBody as any) as PhysicsBody | undefined;
        const pos = e.getComponent(Position as any) as Position | undefined;
        if (pb && pos) {
          overlayCount += 1; // One overlay per velocity flag
        }
      }
    }
    if (!anyFlagsActive) {
      this.handleDeactivation();
      return;
    }
    this.previousActive = true;
    this.lastOverlayCount = overlayCount;
    const payload = { overlays: overlayCount };
    this.eventBus.publish(EVT_PHYSICS_DEBUG, payload as any);
  };

  private handleDeactivation() {
    if (this.previousActive) {
      // Simulate cleanup by resetting overlay count.
      this.lastOverlayCount = 0;
    }
    this.previousActive = false;
  }
}
