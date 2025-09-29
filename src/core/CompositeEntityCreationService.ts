import { Entity } from "@core/Entity";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { PhysicsCreationParamsBase } from "@interfaces/PhysicsCreationParams";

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

  createPhysicsObject(params: PhysicsCreationParamsBase): Entity {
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
