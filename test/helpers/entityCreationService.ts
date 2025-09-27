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
      entity.addComponent(
        new Position(params.position.x, params.position.y, params.position.z),
      );
      entity.addComponent(
        new Rotation(
          params.rotation.x,
          params.rotation.y,
          params.rotation.z,
          params.rotation.w,
        ),
      );
      entity.addComponent(
        new PhysicsBody(params.mass, params.friction, params.restitution),
      );
      params.world.addEntity(entity);
      return entity;
    },
  };
}
