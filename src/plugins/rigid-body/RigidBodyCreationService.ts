import { IEntityCreationService } from '@interfaces/IEntityCreationService';
import { World } from '@core/World';
import { Entity } from '@core/Entity';
import { Position } from './components/Position';
import { Rotation } from './components/Rotation';
import { PhysicsBody } from './components/PhysicsBody';

export class RigidBodyCreationService implements IEntityCreationService {
  getName(): string { return 'RigidBodyEntityCreation'; }
  supports(kind: string): boolean {
    return ['cube','sphere','cylinder'].includes(kind);
  }
  createPhysicsObject(params: {
    shape: 'cube' | 'sphere' | 'cylinder';
    size?: any;
    mass: number;
    friction: number;
    restitution: number;
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; z: number; w: number };
    world: World;
  }): Entity {
    const entity = new Entity();
    entity.addComponent(new Position(params.position.x, params.position.y, params.position.z));
    entity.addComponent(new Rotation(params.rotation.x, params.rotation.y, params.rotation.z, params.rotation.w));
    entity.addComponent(new PhysicsBody(params.mass, params.friction, params.restitution));
    params.world.addEntity(entity);
    return entity;
  }
}
