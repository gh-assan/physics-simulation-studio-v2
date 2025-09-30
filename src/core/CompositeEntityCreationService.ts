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
  // Public readonly exposure required for existing integration tests that
  // introspect underlying plugin creation services. (Task24 note: consider
  // replacing with explicit accessor in future to reduce surface.)
  constructor(public readonly services: IEntityCreationService[]) {
    // no-op constructor; services injected
  }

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
    throw new Error(`No IEntityCreationService is available that supports shape '${params.shape}'.`);
  }

  /**
   * Task24: UI decoupling support – delegate UI state based creation to all underlying services
   * that implement createFromUIState. Services decide internally if state is relevant.
   */
  createFromUIState(state: Record<string, any>, world: import("./World").World): void {
    for (const svc of this.services) {
      if ("createFromUIState" in svc && typeof (svc as any).createFromUIState === "function") {
        try {
          (svc as { createFromUIState: (s: Record<string, any>, w: import("./World").World) => void }).createFromUIState(state, world);
        } catch {
          /* ignore individual service failure */
        }
      }
    }
  }

  /**
   * Backwards compatibility accessor used by certain integration tests that expect
   * a single service-like object exposing createPhysicsObject directly on the composite.
   * Prefer calling createPhysicsObject() on the composite itself.
   */
  public get createPhysicsObjectDirect() {
    return (spec: PhysicsCreationParamsBase) => this.createPhysicsObject(spec);
  }
}
