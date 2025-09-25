
import { PhysicsEngine } from '@core/PhysicsEngine';
import { World } from '@core/World';
import { System } from '@core/System';
import { PhysicsQueryAdapter } from '../physics/PhysicsQueryAdapter';
import { ApplicationEventBus } from '@core/ApplicationEventBus';
import { Position } from '../components/Position';
import { Rotation } from '../components/Rotation';
import { PhysicsBody } from '../components/PhysicsBody';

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

    if (this.adapter) {
      // Sync transforms
      const bodies = this.adapter.consumeActiveBodies();
      if (bodies.length) {
        const entities = this.world.getEntities();
        const map = new Map(entities.map(e => [e.id, e] as const));
        for (const b of bodies) {
          const ent = map.get(b.entityId);
          if (!ent) continue;
          const pos: any = ent.getComponent?.(Position as any);
          const rot: any = ent.getComponent?.(Rotation as any);
          if (pos) { pos.x = b.translation.x; pos.y = b.translation.y; pos.z = b.translation.z; }
          if (rot) { rot.x = b.rotation.x; rot.y = b.rotation.y; rot.z = b.rotation.z; rot.w = b.rotation.w; }
        }
      }
      // Publish collisions with deduplication (Hard Constraint #5)
      const collisions = this.adapter.consumeCollisions();
      if (collisions.length && this.eventBus) {
        const uniqueCollisions = this.deduplicateCollisions(collisions);
        for (const c of uniqueCollisions) {
          (this.eventBus as any).publish('collision', { a: c.aEntityId, b: c.bEntityId, impulse: c.impulse });
        }
      }
    }
    // Simple placeholder damping application on PhysicsBody velocity fields if present
  const entities = this.world.getEntities();
    const dtSeconds = (deltaTime || 0) / 1000;
    if (dtSeconds > 0) {
      for (const ent of entities) {
  const physicsBody: any = ent.getComponent?.(PhysicsBody as any);
        if (physicsBody && (physicsBody.linearDamping > 0 || physicsBody.angularDamping > 0)) {
          const linearFactor = Math.max(0, 1 - physicsBody.linearDamping * dtSeconds);
            if (physicsBody.vx !== undefined) physicsBody.vx *= linearFactor;
            if (physicsBody.vy !== undefined) physicsBody.vy *= linearFactor;
            if (physicsBody.vz !== undefined) physicsBody.vz *= linearFactor;
          const angularFactor = Math.max(0, 1 - physicsBody.angularDamping * dtSeconds);
            if (physicsBody.avx !== undefined) physicsBody.avx *= angularFactor;
            if (physicsBody.avy !== undefined) physicsBody.avy *= angularFactor;
            if (physicsBody.avz !== undefined) physicsBody.avz *= angularFactor;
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
      const {aEntityId, bEntityId} = collision;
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
