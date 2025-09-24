import { ApplicationEventBus } from '@core/ApplicationEventBus';
import { System } from '@core/System';
import { World } from '@core/World';
import { ForcesQueue } from '../components/ForcesQueue';
import { PhysicsBody } from '../components/PhysicsBody';

export class ForceApplicationSystem extends System {
  constructor(private world: World, private eventBus: ApplicationEventBus) {
    super();
  }
  update(delta: number): void {
    // Iterate all entities and process those with both PhysicsBody & ForcesQueue
    const entities = this.world.getEntities();
    if (!entities || entities.length === 0) return;

    for (const e of entities) {
      const pb = e.getComponent(PhysicsBody as any) as PhysicsBody | undefined;
      const fq = e.getComponent(ForcesQueue as any) as ForcesQueue | undefined;
      if (!pb || !fq) continue; // Missing required components
      if (!fq.impulses.length) continue; // Nothing queued

      // Sum impulses
      let sx = 0, sy = 0, sz = 0;
      for (const imp of fq.impulses) {
        // Backwards compatibility: test used addImpulse(vec) while component stores {vec}
        const vec = (imp as any).vec || imp; // allow either shape
        sx += vec.x || 0;
        sy += vec.y || 0;
        sz += vec.z || 0;
      }

      // Initialize velocity properties if absent (kept on pb as loose props per tests)
      (pb as any).vx = ((pb as any).vx ?? 0) + sx;
      (pb as any).vy = ((pb as any).vy ?? 0) + sy;
      (pb as any).vz = ((pb as any).vz ?? 0) + sz;

      // Emit force-applied event (cast accepted by tests)
      this.eventBus.publish('force-applied' as any, {
        entityId: e.id,
        applied: { x: sx, y: sy, z: sz },
        count: fq.impulses.length,
      });

      // Clear queue
      fq.clear();
    }
  }
}
