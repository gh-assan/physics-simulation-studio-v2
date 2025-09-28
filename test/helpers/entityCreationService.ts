import { Entity } from "@core/Entity";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";

/**
 * Factory returning a deterministic IEntityCreationService used across multiple studio scene tests
 * to reduce duplicate inline definitions.
 */
export function createDeterministicEntityCreationService(): IEntityCreationService {
  return {
    getName: () => "TestCreationService",
    supports: () => true,
    createPhysicsObject: (params: any) => {
      const entity = new Entity();
      const pos = params.position || { x: 0, y: 0, z: 0 };
      const rot = params.rotation || { x: 0, y: 0, z: 0, w: 1 };
      const mass = params.mass ?? 1;
      const friction = params.friction ?? 0.5;
      const restitution = params.restitution ?? 0.1;
      entity.addComponent(new Position(pos.x, pos.y, pos.z));
      entity.addComponent(new Rotation(rot.x, rot.y, rot.z, rot.w));
      entity.addComponent(new PhysicsBody(mass, friction, restitution));
      params.world.addEntity(entity);
      return entity;
    },
  };
}
