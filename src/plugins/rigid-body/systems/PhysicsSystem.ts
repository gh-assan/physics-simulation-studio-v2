
import { ApplicationEventBus } from '@core/ApplicationEventBus';
import { PhysicsEngine } from '@core/PhysicsEngine';
import { System } from '@core/System';
import { World } from '@core/World';
import { PhysicsBody } from '../components/PhysicsBody';
import { Position } from '../components/Position';
import { Rotation } from '../components/Rotation';
import { PhysicsQueryAdapter } from '../physics/PhysicsQueryAdapter';

export class PhysicsSystem extends System {
  constructor(
    private physicsEngine: PhysicsEngine,
    private world: World,
    private adapter?: PhysicsQueryAdapter,
    private eventBus?: ApplicationEventBus
  ) {
    super();
  }
  // Instance-level execute (Task 15 migration): accepts _entities (ignored) and deltaTime (ms)
  execute = (_entities: any[], deltaTime: number): void => {
    this.physicsEngine.step();

    // 1. Rebuild active bodies snapshot (no reuse of previous frame caches)
    if (this.adapter) {
      const active: any[] = [];
      const entities = this.world.getEntities();
      for (const ent of entities) {
        const pb: any = ent.getComponent?.(PhysicsBody as any);
        if (!pb || !pb.rapierBody) continue;
        try {
          const rb = pb.rapierBody;
          const tRaw = rb.translation?.();
          const rRaw = rb.rotation?.();
            if (tRaw && rRaw) {
              // Copy primitives immediately (avoid holding onto internal objects)
              const t = { x: +tRaw.x, y: +tRaw.y, z: +tRaw.z };
              const r = { x: +rRaw.x, y: +rRaw.y, z: +rRaw.z, w: +rRaw.w };
              active.push({ entityId: ent.id, translation: t, rotation: r });
            }
        } catch { /* ignore per-body errors */ }
      }
      this.adapter.setActiveBodies(active);
      if (!this.adapter.consumeCollisions().length) this.adapter.setCollisions([]);
    }

    // 2. Sync snapshot -> ECS components
    if (this.adapter) {
      const bodies = this.adapter.consumeActiveBodies();
      if (bodies.length) {
        const map = new Map(this.world.getEntities().map(e => [e.id, e] as const));
        for (const b of bodies) {
          const ent = map.get(b.entityId);
          if (!ent) continue;
          const pos: any = ent.getComponent?.(Position as any);
          const rot: any = ent.getComponent?.(Rotation as any);
          if (pos) { pos.x = b.translation.x; pos.y = b.translation.y; pos.z = b.translation.z; }
          if (rot) { rot.x = b.rotation.x; rot.y = b.rotation.y; rot.z = b.rotation.z; rot.w = b.rotation.w; }
        }
      }
      // Publish collisions (unchanged logic)
      const collisions = this.adapter.consumeCollisions();
      if (collisions.length && this.eventBus) {
        const uniqueCollisions = this.deduplicateCollisions(collisions);
        for (const c of uniqueCollisions) {
          (this.eventBus as any).publish('collision', { a: c.aEntityId, b: c.bEntityId, impulse: c.impulse });
        }
      }
    }

    // 3. Apply damping (unchanged semantics)
    const entities = this.world.getEntities();
    const dtSeconds = (deltaTime || 0) / 1000;
    if (dtSeconds > 0) {
      for (const ent of entities) {
        const body: any = ent.getComponent?.(PhysicsBody as any);
        if (body && (body.linearDamping > 0 || body.angularDamping > 0)) {
          const linearFactor = Math.max(0, 1 - body.linearDamping * dtSeconds);
          if (body.vx !== undefined) body.vx *= linearFactor;
          if (body.vy !== undefined) body.vy *= linearFactor;
          if (body.vz !== undefined) body.vz *= linearFactor;
          const angularFactor = Math.max(0, 1 - body.angularDamping * dtSeconds);
          if (body.avx !== undefined) body.avx *= angularFactor;
          if (body.avy !== undefined) body.avy *= angularFactor;
          if (body.avz !== undefined) body.avz *= angularFactor;
        }
      }
    }
  };

  /**
   * Deduplicate collision pairs to prevent (A,B) and (B,A) duplicates in the same frame.
   * Per Hard Constraint #5: Collision Deduplication.
   */
  private deduplicateCollisions(collisions: any[]): any[] {
    const seenPairs = new Set<string>();
    const uniqueCollisions: any[] = [];

    for (const collision of collisions) {
      const { aEntityId, bEntityId } = collision;
      if (!aEntityId || !bEntityId) continue;

      // Create normalized pair key (smaller ID first to ensure consistency)
      const ids = [aEntityId, bEntityId].sort();
      const pairKey = `${ids[0]}-${ids[1]}`;

      if (!seenPairs.has(pairKey)) {
        seenPairs.add(pairKey);
        // Always emit with consistent ordering (smaller ID as 'a')
        uniqueCollisions.push({
          aEntityId: ids[0],
          bEntityId: ids[1],
          impulse: collision.impulse
        });
      }
    }

    return uniqueCollisions;
  }
}
