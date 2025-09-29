import { Entity } from "@core/Entity";
import { PhysicsCreationParamsBase } from "./PhysicsCreationParams";

/**
 * IEntityCreationService
 * ----------------------
 * Plugin-owned service responsible for creating domain entities (ECS) with
 * appropriate components without leaking component construction into UI or
 * other orchestration layers.
 */
export interface IEntityCreationService {
  /** Human-readable name */
  getName(): string;
  /** Returns true if this service supports creating the given primitive/object type */
  supports(kind: string): boolean;
  /**
   * Create a physics-enabled entity.
   * (We keep params intentionally generic so UI/studio layers don't import component classes.)
   */
  createPhysicsObject(params: PhysicsCreationParamsBase): Entity;
}
