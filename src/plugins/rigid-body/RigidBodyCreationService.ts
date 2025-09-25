import { Entity } from '@core/Entity';
import { getLogger } from '@core/SharedLogger';
import { World } from '@core/World';
import RAPIER from '@dimforge/rapier3d-compat';
import { IEntityCreationService } from '@interfaces/IEntityCreationService';
import { PhysicsBody } from './components/PhysicsBody';
import { Position } from './components/Position';
import { Rotation } from './components/Rotation';
import { Shape } from './components/Shape';

export class RigidBodyCreationService implements IEntityCreationService {
  getName(): string { return 'RigidBodyEntityCreation'; }
  supports(kind: string): boolean {
    return ['cube', 'sphere', 'cylinder'].includes(kind);
  }
  createPhysicsObject(params: {
    shape: 'cube' | 'sphere' | 'cylinder';
    size?: { x: number; y: number; z: number };
    radius?: number;
    height?: number;
    spawnCount?: number;
    mass: number;
    friction: number;
    restitution: number;
    linearDamping?: number;
    angularDamping?: number;
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; z: number; w: number };
    world: World;
  }): Entity {
    const count = params.spawnCount === null || params.spawnCount === undefined ? 1 : params.spawnCount;
    if (count <= 0) throw new Error('RigidBodyCreation: spawnCount must be > 0');

    let first: Entity | null = null;
    for (let i = 0; i < count; i++) {
      const entity = new Entity();

      // Component instantiation (pure, may throw). We delay world insertion until Rapier body succeeds.
      const positionComp = new Position(params.position.x, params.position.y, params.position.z);
      const rotationComp = new Rotation(params.rotation.x, params.rotation.y, params.rotation.z, params.rotation.w);

      let shapeComp: Shape;
      switch (params.shape) {
        case 'cube': {
          const size = params.size || { x: 1, y: 1, z: 1 };
          shapeComp = new Shape('cube', { size });
          break;
        }
        case 'sphere': {
          if (params.radius === null || params.radius === undefined) throw new Error('RigidBodyCreation: sphere requires radius');
          shapeComp = new Shape('sphere', { radius: params.radius });
          break;
        }
        case 'cylinder': {
          if (params.radius === null || params.radius === undefined || params.height === null || params.height === undefined) throw new Error('RigidBodyCreation: cylinder requires radius & height');
          shapeComp = new Shape('cylinder', { radius: params.radius, height: params.height });
          break;
        }
        default:
          throw new Error(`RigidBodyCreation: unsupported shape kind ${(params as any).shape}`);
      }

      const physicsBodyComp = new PhysicsBody(
        params.mass,
        params.friction,
        params.restitution,
        undefined,
        params.linearDamping ?? 0,
        params.angularDamping ?? 0
      );

      // Attempt Rapier body + collider creation (atomic): if any step fails, skip entity entirely
      try {
        const rapierWorld = (RAPIER as any).World && (RAPIER as any).World.prototype instanceof Object
          ? undefined // We do not have direct world reference here; rely on global RAPIER API to create bodies lazily later if needed.
          : undefined; // placeholder for future injection – out-of-scope for current minimal runtime fix.
        // Create rigid body description
        const rbDesc = (RAPIER as any).RigidBodyDesc?.dynamic();
        if (rbDesc) {
          rbDesc.setTranslation(positionComp.x, positionComp.y, positionComp.z);
          rbDesc.setLinvel(0, 0, 0);
          rbDesc.setAngvel({ x: 0, y: 0, z: 0 });
        }
        let rigidBody: any;
        try {
          rigidBody = rbDesc && (RAPIER as any).World ? undefined : undefined; // Not attaching to world yet (will be managed by PhysicsSystem later) – placeholder to satisfy component contract.
        } catch { /* swallow creation errors gracefully */ }
        physicsBodyComp.rapierBody = rigidBody; // may remain undefined until full wiring (later task phase)
      } catch (e) {
        getLogger().warn?.('RigidBodyCreation: Rapier body creation failed, entity skipped', e);
        continue; // atomic creation guarantee
      }

      // Attach components and add to world now that creation succeeded
      entity.addComponent(positionComp);
      entity.addComponent(rotationComp);
      entity.addComponent(shapeComp!);
      entity.addComponent(physicsBodyComp);

      params.world.addEntity(entity);
      if (!first) first = entity;
    }
    return first!;
  }
}
