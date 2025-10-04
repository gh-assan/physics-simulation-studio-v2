import { Entity } from "@core/Entity";
import { CelestialBody } from "@plugins/solar-system/components/CelestialBody";
import { GravitationalBody } from "@plugins/solar-system/components/GravitationalBody";
import { Position } from "@plugins/solar-system/components/Position";
import { Velocity } from "@plugins/solar-system/components/Velocity";
import { SolarSystemEngine, SolarSystemEngineOptions } from "@plugins/solar-system/physics/engine/SolarSystemEngine";
import { BodyState } from "@plugins/solar-system/physics/types";

/**
 * SolarSystemPhysicsAdapter
 *
 * Bridge between the preserved SolarSystemEngine and the new ECS components.
 * This adapter allows us to keep the working physics engine while transitioning
 * to ECS architecture gradually.
 *
 * Responsibilities:
 * - Convert ECS component data to SolarSystemEngine format
 * - Initialize and manage the SolarSystemEngine instance
 * - Update ECS components with physics simulation results
 * - Provide unified interface for systems to interact with physics
 */
export class SolarSystemPhysicsAdapter {
  private engine: SolarSystemEngine | null = null;
  private entityToBodyIndex = new Map<Entity, number>();
  private bodyIndexToEntity = new Map<number, Entity>();

  constructor(private options?: Partial<SolarSystemEngineOptions>) {}

  /**
   * Initialize the physics engine with entities that have required components
   */
  initializeFromEntities(entities: Entity[]): void {
    const bodies = entities
      .filter((entity) => this.hasRequiredComponents(entity))
      .map((entity, index) => {
        // Store bidirectional mapping
        this.entityToBodyIndex.set(entity, index);
        this.bodyIndexToEntity.set(index, entity);

        return this.entityToBodyInit(entity);
      });

    const engineOptions: SolarSystemEngineOptions = {
      bodies,
      gravitationalConstant: this.options?.gravitationalConstant,
      mutualGravity: this.options?.mutualGravity ?? true,
    };

    this.engine = new SolarSystemEngine(engineOptions);
  }

  /**
   * Check if entity has all required components for physics simulation
   */
  private hasRequiredComponents(entity: Entity): boolean {
    return entity.hasComponent(CelestialBody as any) && entity.hasComponent(Position as any) && entity.hasComponent(Velocity as any) && entity.hasComponent(GravitationalBody as any);
  }

  /**
   * Convert entity components to SolarSystemEngine body initialization format
   */
  private entityToBodyInit(entity: Entity) {
    const celestial = entity.getComponent(CelestialBody as any) as CelestialBody;
    const position = entity.getComponent(Position as any) as Position;
    const velocity = entity.getComponent(Velocity as any) as Velocity;
    const gravitational = entity.getComponent(GravitationalBody as any) as GravitationalBody;

    if (!celestial || !position || !velocity || !gravitational) {
      throw new Error("Entity missing required components");
    }

    return {
      name: celestial.name,
      mass: celestial.mass, // Mass comes from CelestialBody
      position: [position.x, position.y, position.z] as [number, number, number],
      velocity: [velocity.linearX, velocity.linearY, velocity.linearZ] as [number, number, number],
    };
  }

  /**
   * Advance physics simulation by dt seconds
   */
  step(dt: number): void {
    if (!this.engine) {
      throw new Error("SolarSystemPhysicsAdapter: Engine not initialized. Call initializeFromEntities() first.");
    }

    this.engine.step(dt);
  }

  /**
   * Update ECS components with current physics state
   */
  syncToComponents(): void {
    if (!this.engine) return;

    const bodies = this.engine.getBodies();

    for (let i = 0; i < bodies.length; i++) {
      const body = bodies[i];
      const entity = this.bodyIndexToEntity.get(i);

      if (!entity) continue;

      // Update position component
      const position = entity.getComponent(Position as any) as Position;
      if (position) {
        position.x = body.x;
        position.y = body.y;
        position.z = body.z;
      }

      // Update velocity component
      const velocity = entity.getComponent(Velocity as any) as Velocity;
      if (velocity) {
        velocity.linearX = body.vx;
        velocity.linearY = body.vy;
        velocity.linearZ = body.vz;
      }
    }
  }

  /**
   * Get total system energy
   */
  getTotalEnergy(): number {
    if (!this.engine) return 0;
    return this.engine.getTotalEnergy();
  }

  /**
   * Get last measured orbital period
   */
  getLastMeasuredPeriod(): number | null {
    if (!this.engine) return null;
    return this.engine.getLastMeasuredPeriod() ?? null;
  }

  /**
   * Get last measured period for specific body
   */
  getLastMeasuredPeriodFor(name: string): number | null {
    if (!this.engine) return null;
    return this.engine.getLastMeasuredPeriodFor(name) ?? null;
  }

  /**
   * Get current simulation time
   */
  getSimulationTime(): number {
    if (!this.engine) return 0;
    return this.engine.getSimulationTime();
  }

  /**
   * Get raw body states (for debugging/metrics)
   */
  getBodies(): ReadonlyArray<BodyState> {
    if (!this.engine) return [];
    return this.engine.getBodies();
  }

  /**
   * Check if adapter is ready for physics simulation
   */
  isInitialized(): boolean {
    return this.engine !== null;
  }

  /**
   * Get entity by body name (useful for debugging)
   */
  getEntityByBodyName(name: string): Entity | null {
    const bodies = this.getBodies();
    const bodyIndex = bodies.findIndex((body) => body.name === name);
    if (bodyIndex === -1) return null;
    return this.bodyIndexToEntity.get(bodyIndex) ?? null;
  }

  /**
   * Add a new entity to the simulation
   * Note: This requires engine reinitialization - expensive operation
   */
  addEntity(entity: Entity): void {
    if (!this.hasRequiredComponents(entity)) {
      throw new Error("Entity missing required components for physics simulation");
    }

    // For now, we need to reinitialize the engine with all entities
    // In the future, we might optimize this with dynamic body addition
    const allEntities = Array.from(this.bodyIndexToEntity.values());
    allEntities.push(entity);
    this.initializeFromEntities(allEntities);
  }

  /**
   * Remove entity from simulation
   * Note: This requires engine reinitialization - expensive operation
   */
  removeEntity(entity: Entity): void {
    const bodyIndex = this.entityToBodyIndex.get(entity);
    if (bodyIndex === undefined) return;

    // Clean up mappings
    this.entityToBodyIndex.delete(entity);
    this.bodyIndexToEntity.delete(bodyIndex);

    // Reinitialize with remaining entities
    const remainingEntities = Array.from(this.bodyIndexToEntity.values());
    if (remainingEntities.length > 0) {
      this.initializeFromEntities(remainingEntities);
    } else {
      this.engine = null;
    }
  }

  /**
   * Get direct access to the underlying physics engine
   * Use with caution - prefer adapter methods when possible
   */
  getEngine(): SolarSystemEngine | null {
    return this.engine;
  }

  /**
   * Enable or disable mutual gravity interactions
   * Note: This requires engine reinitialization - expensive operation
   */
  setMutualGravity(enabled: boolean): void {
    if (!enabled !== !this.options?.mutualGravity) {
      // Update options and reinitialize engine
      this.options = { ...this.options, mutualGravity: enabled };

      // Reinitialize with current entities if engine exists
      if (this.engine) {
        const currentEntities = Array.from(this.bodyIndexToEntity.values());
        if (currentEntities.length > 0) {
          this.initializeFromEntities(currentEntities);
        }
      }
    }
  }

  /**
   * Check if mutual gravity is currently enabled
   */
  isMutualGravityEnabled(): boolean {
    return this.options?.mutualGravity ?? true;
  }
}
