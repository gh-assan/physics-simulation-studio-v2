import { IEntityCreationService } from '@interfaces/IEntityCreationService';
import { World } from '@core/World';
import { Entity } from '@core/Entity';
import { Position } from './components/Position';
import { Rotation } from './components/Rotation';
import { PhysicsBody } from './components/PhysicsBody';
import { Shape } from './components/Shape';

export class RigidBodyCreationService implements IEntityCreationService {
  getName(): string { return 'RigidBodyEntityCreation'; }
  supports(kind: string): boolean {
    return ['cube','sphere','cylinder'].includes(kind);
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
      entity.addComponent(new Position(params.position.x, params.position.y, params.position.z));
      entity.addComponent(new Rotation(params.rotation.x, params.rotation.y, params.rotation.z, params.rotation.w));

      // Shape component creation & validation
      switch (params.shape) {
        case 'cube': {
          const size = params.size || { x: 1, y: 1, z: 1 };
          entity.addComponent(new Shape('cube', { size }));
          break;
        }
        case 'sphere': {
          if (params.radius === null || params.radius === undefined) throw new Error('RigidBodyCreation: sphere requires radius');
            entity.addComponent(new Shape('sphere', { radius: params.radius }));
          break;
        }
        case 'cylinder': {
          if (params.radius === null || params.radius === undefined || params.height === null || params.height === undefined) throw new Error('RigidBodyCreation: cylinder requires radius & height');
          entity.addComponent(new Shape('cylinder', { radius: params.radius, height: params.height }));
          break;
        }
        default:
          throw new Error(`RigidBodyCreation: unsupported shape kind ${(params as any).shape}`);
      }

      const pb = new PhysicsBody(
        params.mass,
        params.friction,
        params.restitution,
        undefined,
        params.linearDamping ?? 0,
        params.angularDamping ?? 0
      );
      entity.addComponent(pb);

      params.world.addEntity(entity);
      if (!first) first = entity;
    }
    return first!;
  }
}
