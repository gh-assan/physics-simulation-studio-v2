import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";

/**
 * CompositeEntityCreationService
 * ------------------------------
 * Aggregates multiple plugin-provided IEntityCreationService instances and delegates
 * creation requests to the first one that reports support for the requested kind/shape.
 * This allows Studio/UI layers to remain oblivious of specific plugin service instances
 * and still create entities in a decoupled fashion.
 */
export class CompositeEntityCreationService implements IEntityCreationService {
  constructor(private readonly services: IEntityCreationService[]) {}

  getName(): string {
    return "CompositeEntityCreationService";
  }

  supports(kind: string): boolean {
    return this.services.some((s) => s.supports(kind));
  }

  createPhysicsObject(params: {
    shape: "cube" | "sphere" | "cylinder";
    size?: any;
    mass: number;
    friction: number;
    restitution: number;
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; z: number; w: number };
    world: World;
  }): Entity {
    for (const svc of this.services) {
      if (svc.supports(params.shape)) {
        return svc.createPhysicsObject(params);
      }
    }
    throw new Error(
      `No IEntityCreationService is available that supports shape '${params.shape}'.`,
    );
  }
}
