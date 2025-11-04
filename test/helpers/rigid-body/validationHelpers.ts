/**
 * Rigid Body Validation Helpers
 *
 * Shared validator classes extracted from validation test files.
 * Eliminates ~600 lines of duplicated validation logic across tests.
 *
 * Validators included:
 * - StatePersistenceValidator
 * - ResourceCleanupValidator
 * - IntegrationStabilityValidator
 * - ErrorPropagationValidator
 * - BoundaryConditionValidator
 * - MassAwarePhysicsValidator
 */
import { Entity } from "@core/Entity";
import type { World } from "@core/World";
import { ForcesQueue } from "@plugins/rigid-body/components/ForcesQueue";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { Velocity } from "@plugins/rigid-body/components/Velocity";

// ============================================================================
// Type Definitions
// ============================================================================

export interface EntityStateSnapshot {
  entityId: string;
  position: { x: number; y: number; z: number } | null;
  rotation: { x: number; y: number; z: number; w: number } | null;
  physicsBody: any | null;
  velocity: any | null;
  forcesQueue: any | null;
}

export interface StateComparisonResult {
  equal: boolean;
  differences: string[];
}

export interface CleanupReport {
  passed: boolean;
  entityCountDelta: number;
  listenerCountDelta: number;
  trackedReferences: number;
  violations: string[];
}

export interface PhysicsSnapshot {
  totalEnergy: number;
  totalMomentum: { x: number; y: number; z: number };
  entityStates: EntityStateSnapshot[];
}

export interface BoundaryConfig {
  min: { x: number; y: number; z: number };
  max: { x: number; y: number; z: number };
}

// ============================================================================
// StatePersistenceValidator
// ============================================================================

/**
 * Validates entity state persistence across simulation interruption
 */
export class StatePersistenceValidator {
  /**
   * Capture complete entity state snapshot
   */
  public captureEntityState(entity: Entity): EntityStateSnapshot {
    const position = entity.getComponent(Position as any) as Position;
    const rotation = entity.getComponent(Rotation as any) as Rotation;
    const physicsBody = entity.getComponent(PhysicsBody as any) as PhysicsBody;
    const velocity = entity.getComponent(Velocity as any) as Velocity;
    const forces = entity.getComponent(ForcesQueue as any) as ForcesQueue;

    return {
      entityId: entity.id,
      position: position ? { x: position.x, y: position.y, z: position.z } : null,
      rotation: rotation ? { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w } : null,
      physicsBody: physicsBody
        ? {
            mass: physicsBody.mass,
            friction: physicsBody.friction,
            restitution: physicsBody.restitution,
            linearDamping: physicsBody.linearDamping,
            angularDamping: physicsBody.angularDamping,
          }
        : null,
      velocity: velocity
        ? {
            linearX: velocity.linearX,
            linearY: velocity.linearY,
            linearZ: velocity.linearZ,
            angularX: velocity.angularX,
            angularY: velocity.angularY,
            angularZ: velocity.angularZ,
          }
        : null,
      forcesQueue: forces
        ? {
            queueLength: forces.impulses.length,
            queueContents: forces.impulses.map((imp) => ({ ...imp })),
          }
        : null,
    };
  }

  /**
   * Compare two state snapshots for equality
   */
  public compareStates(state1: EntityStateSnapshot, state2: EntityStateSnapshot, tolerance = 1e-10): StateComparisonResult {
    const differences: string[] = [];

    if (state1.entityId !== state2.entityId) {
      differences.push(`Entity ID mismatch: ${state1.entityId} vs ${state2.entityId}`);
    }

    // Compare positions
    if (state1.position && state2.position) {
      if (Math.abs(state1.position.x - state2.position.x) > tolerance) {
        differences.push(`Position X: ${state1.position.x} vs ${state2.position.x}`);
      }
      if (Math.abs(state1.position.y - state2.position.y) > tolerance) {
        differences.push(`Position Y: ${state1.position.y} vs ${state2.position.y}`);
      }
      if (Math.abs(state1.position.z - state2.position.z) > tolerance) {
        differences.push(`Position Z: ${state1.position.z} vs ${state2.position.z}`);
      }
    } else if (state1.position !== state2.position) {
      differences.push(`Position component presence mismatch`);
    }

    // Compare rotations
    if (state1.rotation && state2.rotation) {
      if (Math.abs(state1.rotation.x - state2.rotation.x) > tolerance) {
        differences.push(`Rotation X: ${state1.rotation.x} vs ${state2.rotation.x}`);
      }
      if (Math.abs(state1.rotation.y - state2.rotation.y) > tolerance) {
        differences.push(`Rotation Y: ${state1.rotation.y} vs ${state2.rotation.y}`);
      }
      if (Math.abs(state1.rotation.z - state2.rotation.z) > tolerance) {
        differences.push(`Rotation Z: ${state1.rotation.z} vs ${state2.rotation.z}`);
      }
      if (Math.abs(state1.rotation.w - state2.rotation.w) > tolerance) {
        differences.push(`Rotation W: ${state1.rotation.w} vs ${state2.rotation.w}`);
      }
    } else if (state1.rotation !== state2.rotation) {
      differences.push(`Rotation component presence mismatch`);
    }

    return {
      equal: differences.length === 0,
      differences,
    };
  }
}

// ============================================================================
// ResourceCleanupValidator
// ============================================================================

/**
 * Validates proper resource cleanup and memory management
 */
export class ResourceCleanupValidator {
  private initialEntityCount = 0;
  private initialEventListenerCount = 0;
  private trackedReferences: any[] = [];

  /**
   * Establish baseline resource usage
   */
  public establishBaseline(world: World, eventBus?: any): void {
    this.initialEntityCount = world.getEntities().length;
    this.initialEventListenerCount = this.getEventListenerCount(eventBus);
  }

  /**
   * Track references to objects that should be cleaned up
   */
  public trackReference(entity: any, component?: any, world?: any, debugMessage?: string): void {
    this.trackedReferences.push({
      entity,
      component,
      world,
      debugMessage: debugMessage || "tracked reference",
    });
  }

  /**
   * Validate cleanup occurred properly
   */
  public validateCleanup(world: World, eventBus?: any, tolerance = 0): CleanupReport {
    const currentEntityCount = world.getEntities().length;
    const currentListenerCount = this.getEventListenerCount(eventBus);

    const entityDelta = currentEntityCount - this.initialEntityCount;
    const listenerDelta = currentListenerCount - this.initialEventListenerCount;

    const violations: string[] = [];

    if (entityDelta > tolerance) {
      violations.push(`Entity leak: ${entityDelta} entities not cleaned up`);
    }

    if (listenerDelta > tolerance) {
      violations.push(`Listener leak: ${listenerDelta} listeners not cleaned up`);
    }

    return {
      passed: violations.length === 0,
      entityCountDelta: entityDelta,
      listenerCountDelta: listenerDelta,
      trackedReferences: this.trackedReferences.length,
      violations,
    };
  }

  /**
   * Reset validator state
   */
  public reset(): void {
    this.initialEntityCount = 0;
    this.initialEventListenerCount = 0;
    this.trackedReferences = [];
  }

  private getEventListenerCount(eventBus: any): number {
    // Placeholder - would need actual event bus API
    return eventBus?.__listenerCount?.() || 0;
  }
}

// ============================================================================
// IntegrationStabilityValidator
// ============================================================================

/**
 * Validates numerical stability of physics integration
 */
export class IntegrationStabilityValidator {
  private readonly timestep = 16; // 16ms timestep
  private readonly maxPosition = 10000;
  private readonly maxVelocity = 1000;
  private readonly energyTolerance = 0.1; // 10% tolerance

  /**
   * Capture physics state for stability analysis
   */
  public capturePhysicsState(world: World): PhysicsSnapshot {
    const entities = world.getEntities();
    const validator = new StatePersistenceValidator();

    let totalEnergy = 0;
    const totalMomentum = { x: 0, y: 0, z: 0 };
    const entityStates: EntityStateSnapshot[] = [];

    for (const entity of entities) {
      const state = validator.captureEntityState(entity);
      entityStates.push(state);

      // Calculate kinetic energy (simplified)
      if (state.velocity && state.physicsBody) {
        const vx = state.velocity.linearX || 0;
        const vy = state.velocity.linearY || 0;
        const vz = state.velocity.linearZ || 0;
        const mass = state.physicsBody.mass || 1;

        const kineticEnergy = 0.5 * mass * (vx * vx + vy * vy + vz * vz);
        totalEnergy += kineticEnergy;

        totalMomentum.x += mass * vx;
        totalMomentum.y += mass * vy;
        totalMomentum.z += mass * vz;
      }
    }

    return {
      totalEnergy,
      totalMomentum,
      entityStates,
    };
  }

  /**
   * Validate stability between two snapshots
   */
  public validateStability(before: PhysicsSnapshot, after: PhysicsSnapshot): boolean {
    // Check for NaN or infinite values
    for (const state of after.entityStates) {
      if (state.position) {
        if (!Number.isFinite(state.position.x) || !Number.isFinite(state.position.y) || !Number.isFinite(state.position.z)) {
          return false;
        }
      }

      if (state.velocity) {
        if (!Number.isFinite(state.velocity.linearX) || !Number.isFinite(state.velocity.linearY) || !Number.isFinite(state.velocity.linearZ)) {
          return false;
        }
      }
    }

    // Check position/velocity bounds
    for (const state of after.entityStates) {
      if (state.position) {
        const dist = Math.sqrt(state.position.x ** 2 + state.position.y ** 2 + state.position.z ** 2);
        if (dist > this.maxPosition) {
          return false;
        }
      }

      if (state.velocity) {
        const speed = Math.sqrt(state.velocity.linearX ** 2 + state.velocity.linearY ** 2 + state.velocity.linearZ ** 2);
        if (speed > this.maxVelocity) {
          return false;
        }
      }
    }

    return true;
  }
}

// ============================================================================
// ErrorPropagationValidator
// ============================================================================

/**
 * Validates proper error handling and propagation
 */
export class ErrorPropagationValidator {
  private errorCount = 0;
  private originalConsoleError: typeof console.error;

  constructor() {
    this.originalConsoleError = console.error;
  }

  /**
   * Start capturing errors
   */
  public startCapture(): void {
    this.errorCount = 0;
    console.error = (...args: any[]) => {
      this.errorCount++;
      // Optionally still log for debugging
      // this.originalConsoleError(...args);
    };
  }

  /**
   * Stop capturing errors and restore console
   */
  public stopCapture(): number {
    console.error = this.originalConsoleError;
    return this.errorCount;
  }

  /**
   * Check if errors were handled gracefully
   */
  public validateErrorHandling(expectedMinErrors = 0): boolean {
    return this.errorCount >= expectedMinErrors;
  }

  /**
   * Reset error counter
   */
  public reset(): void {
    this.errorCount = 0;
    console.error = this.originalConsoleError;
  }
}

// ============================================================================
// BoundaryConditionValidator
// ============================================================================

/**
 * Validates boundary condition handling
 */
export class BoundaryConditionValidator {
  /**
   * Check if a number is valid and finite
   */
  public isValidNumber(value: any): boolean {
    return typeof value === "number" && Number.isFinite(value) && !Number.isNaN(value);
  }

  /**
   * Validate entity is within boundaries
   */
  public validateBoundary(entity: Entity, bounds: BoundaryConfig): boolean {
    const position = entity.getComponent(Position as any) as Position;

    if (!position) {
      return false;
    }

    return position.x >= bounds.min.x && position.x <= bounds.max.x && position.y >= bounds.min.y && position.y <= bounds.max.y && position.z >= bounds.min.z && position.z <= bounds.max.z;
  }

  /**
   * Find entities violating boundaries
   */
  public detectBoundaryViolation(entities: Entity[], bounds: BoundaryConfig): Entity[] {
    return entities.filter((entity) => !this.validateBoundary(entity, bounds));
  }

  /**
   * Check if position components have valid values
   */
  public validatePositionValues(entity: Entity): boolean {
    const position = entity.getComponent(Position as any) as Position;

    if (!position) {
      return false;
    }

    return this.isValidNumber(position.x) && this.isValidNumber(position.y) && this.isValidNumber(position.z);
  }
}

// ============================================================================
// MassAwarePhysicsValidator
// ============================================================================

/**
 * Validates mass consistency and conservation
 */
export class MassAwarePhysicsValidator {
  private readonly gravityAcceleration = -9.81; // m/s²
  private readonly pixelsPerMeter = 10;

  /**
   * Calculate total mass of all entities
   */
  public calculateTotalMass(entities: Entity[]): number {
    let totalMass = 0;

    for (const entity of entities) {
      const physicsBody = entity.getComponent(PhysicsBody as any) as PhysicsBody;
      if (physicsBody) {
        totalMass += physicsBody.mass;
      }
    }

    return totalMass;
  }

  /**
   * Validate mass consistency (mass doesn't change unexpectedly)
   */
  public validateMassConsistency(entitiesBefore: Entity[], entitiesAfter: Entity[]): boolean {
    const massBefore = this.calculateTotalMass(entitiesBefore);
    const massAfter = this.calculateTotalMass(entitiesAfter);

    return Math.abs(massBefore - massAfter) < 1e-10;
  }

  /**
   * Calculate expected acceleration from force and mass (F = ma, a = F/m)
   */
  public calculateExpectedAcceleration(force: number, mass: number): number {
    if (mass === 0) {
      return 0;
    }
    return force / mass;
  }

  /**
   * Validate physics body has valid mass
   */
  public validateMass(entity: Entity): boolean {
    const physicsBody = entity.getComponent(PhysicsBody as any) as PhysicsBody;

    if (!physicsBody) {
      return false;
    }

    return Number.isFinite(physicsBody.mass) && !Number.isNaN(physicsBody.mass) && physicsBody.mass > 0;
  }
}
