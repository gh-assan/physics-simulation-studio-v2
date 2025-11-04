import { Entity } from "@core/Entity";
import type { World } from "@core/World";

/**
 * ComponentDescriptor - Internal type for component creation
 * @internal
 */
interface ComponentDescriptor {
  ComponentClass: new (...args: any[]) => any;
  data: any;
}

/**
 * EntityBuilder - Fluent API for creating test entities
 *
 * Eliminates 15-20 lines of manual entity setup per test by providing
 * a chainable interface for adding components to entities.
 *
 * @example
 * ```typescript
 * // Before (manual setup):
 * const entity = world.createEntity();
 * const pos = new Position(1, 2, 3);
 * entity.addComponent(pos);
 * const vel = new Velocity(0.5, 0, 0);
 * entity.addComponent(vel);
 *
 * // After (with EntityBuilder):
 * const entity = EntityBuilder.create()
 *   .with(Position, { x: 1, y: 2, z: 3 })
 *   .with(Velocity, { x: 0.5, y: 0, z: 0 })
 *   .build(world);
 * ```
 *
 * @example
 * ```typescript
 * // Create multiple similar entities:
 * const entities = EntityBuilder.create()
 *   .with(Position, { x: 0, y: 0, z: 0 })
 *   .with(RigidBody, { mass: 1 })
 *   .buildMany(world, 10); // Creates 10 entities
 * ```
 */
export class EntityBuilder {
  private components: ComponentDescriptor[] = [];

  /**
   * Create a new EntityBuilder instance
   */
  static create(): EntityBuilder {
    return new EntityBuilder();
  }

  /**
   * Add a component to the entity being built
   *
   * @param ComponentClass - Component constructor
   * @param data - Component data (constructor parameters or object with properties)
   * @returns this builder for chaining
   *
   * @example
   * ```typescript
   * // Simple component with default constructor:
   * builder.with(Position);
   *
   * // Component with data object:
   * builder.with(Position, { x: 1, y: 2, z: 3 });
   *
   * // Component with array of constructor args:
   * builder.with(Position, [1, 2, 3]);
   * ```
   */
  with<T>(ComponentClass: new (...args: any[]) => T, data?: Partial<T> | any[]): this {
    this.components.push({
      ComponentClass,
      data: data ?? {},
    });
    return this;
  }

  /**
   * Build a single entity with all configured components
   *
   * @param world - World instance to add entity to
   * @returns Created entity with all components added
   */
  build(world: World): Entity {
    const entity = new Entity();

    for (const { ComponentClass, data } of this.components) {
      const component = this.createComponent(ComponentClass, data);
      entity.addComponent(component);
    }

    world.addEntity(entity);
    return entity;
  }

  /**
   * Build multiple entities with the same component configuration
   *
   * @param world - World instance to create entities in
   * @param count - Number of entities to create
   * @returns Array of created entities
   *
   * @example
   * ```typescript
   * const balls = EntityBuilder.create()
   *   .with(Position, { x: 0, y: 0, z: 0 })
   *   .with(Velocity, { x: 1, y: 0, z: 0 })
   *   .buildMany(world, 5);
   * ```
   */
  buildMany(world: World, count: number): Entity[] {
    return Array.from({ length: count }, () => this.build(world));
  }

  /**
   * Create a component instance from class and data
   * Handles both object-style data and array-style constructor args
   *
   * @internal
   */
  private createComponent<T>(ComponentClass: new (...args: any[]) => T, data: any): T {
    // If data is already an instance of the component class, use it directly
    if (data instanceof ComponentClass) {
      return data;
    }

    // If no data provided, call constructor with no args
    if (data === undefined || data === null || (typeof data === "object" && !Array.isArray(data) && Object.keys(data).length === 0)) {
      return new ComponentClass();
    }

    // If data is an array, spread as constructor arguments
    if (Array.isArray(data)) {
      return new ComponentClass(...data);
    }

    // If data is an object, extract values in property order and spread as parameters
    if (typeof data === "object") {
      // Get the parameter names from the constructor
      // This is a heuristic: try spreading values, if that fails try passing object directly
      const values = Object.values(data);

      try {
        // Try spreading values as constructor parameters
        const component = new ComponentClass(...values);

        // Verify the component has the expected properties
        // If the constructor accepted the values correctly, they should match
        const componentAsObj = component as any;
        const hasExpectedProps = Object.keys(data).every((key) => key in componentAsObj);

        if (hasExpectedProps) {
          return component;
        }

        // If properties don't match, fallback to direct object pass
        throw new Error("Properties don't match, try direct pass");
      } catch {
        // Fallback: pass object directly (for components that accept config objects)
        return new ComponentClass(data);
      }
    }

    // Fallback: pass data as-is
    return new ComponentClass(data);
  }
}
