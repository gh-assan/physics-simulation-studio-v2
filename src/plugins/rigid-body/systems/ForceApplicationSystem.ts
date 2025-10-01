import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { EVT_PHYSICS_FORCE_APPLIED } from "@core/runtimeEvents";
import { System } from "@core/System";
import { World } from "@core/World";
import { ForcesQueue } from "../components/ForcesQueue";
import { PhysicsBody } from "../components/PhysicsBody";

export class ForceApplicationSystem extends System {
  constructor(
    private world: World,
    private eventBus: ApplicationEventBus
  ) {
    super();
  }
  // Arrow function so instance owns the property (SystemMethodConformity test expects hasOwnProperty('execute')).
  execute = (_entities: any[], _deltaMs: number): void => {
    const entities = this.world.getEntities();
    if (!entities || entities.length === 0) return;
    for (const e of entities) {
      const pb = e.getComponent(PhysicsBody as any) as PhysicsBody | undefined;
      const fq = e.getComponent(ForcesQueue as any) as ForcesQueue | undefined;
      if (!pb || !fq) continue;
      if (!fq.impulses.length) continue;
      let sx = 0,
        sy = 0,
        sz = 0;
      for (const imp of fq.impulses) {
        const vec = (imp as any).vec || imp;
        sx += vec.x || 0;
        sy += vec.y || 0;
        sz += vec.z || 0;
      }
      (pb as any).vx = ((pb as any).vx ?? 0) + sx;
      (pb as any).vy = ((pb as any).vy ?? 0) + sy;
      (pb as any).vz = ((pb as any).vz ?? 0) + sz;
      const payload = {
        entityId: e.id,
        applied: { x: sx, y: sy, z: sz },
        count: fq.impulses.length,
      };
      this.eventBus.publish(EVT_PHYSICS_FORCE_APPLIED, payload as any);
      fq.clear();
    }
  };
}
