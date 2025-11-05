import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { BaseSystem } from "@core/plugin-helpers/systems";
import { EVT_PHYSICS_FORCE_APPLIED } from "@core/runtimeEvents";
import { World } from "@core/World";
import { ForcesQueue } from "../components/ForcesQueue";
import { PhysicsBody } from "../components/PhysicsBody";

export class ForceApplicationSystem extends BaseSystem {
  constructor(
    world: World,
    private eventBus: ApplicationEventBus
  ) {
    super(world);
  }

  protected shouldProcessEntity(entity: Entity): boolean {
    const pb = entity.getComponent(PhysicsBody as any) as PhysicsBody | undefined;
    const fq = entity.getComponent(ForcesQueue as any) as ForcesQueue | undefined;
    return pb !== undefined && fq !== undefined && fq.impulses.length > 0;
  }

  protected processEntities(entities: Entity[], _dtSeconds: number): void {
    for (const entity of entities) {
      const pb = entity.getComponent(PhysicsBody as any) as PhysicsBody;
      const fq = entity.getComponent(ForcesQueue as any) as ForcesQueue;

      // Sum all impulses
      let sx = 0,
        sy = 0,
        sz = 0;
      for (const imp of fq.impulses) {
        const vec = (imp as any).vec || imp;
        sx += vec.x || 0;
        sy += vec.y || 0;
        sz += vec.z || 0;
      }

      // Apply to physics body
      (pb as any).vx = ((pb as any).vx ?? 0) + sx;
      (pb as any).vy = ((pb as any).vy ?? 0) + sy;
      (pb as any).vz = ((pb as any).vz ?? 0) + sz;

      // Publish event
      const payload = {
        entityId: entity.id,
        applied: { x: sx, y: sy, z: sz },
        count: fq.impulses.length,
      };
      this.eventBus.publish(EVT_PHYSICS_FORCE_APPLIED, payload as any);

      // Clear queue
      fq.clear();
    }
  }
}
