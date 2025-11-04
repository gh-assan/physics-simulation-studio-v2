import { Component } from "@core/Component";
import { Entity } from "@core/Entity";
import { World } from "@core/World";
import type { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import type { ISimulationPlugin } from "@interfaces/ISimulationPlugin";
import type { RenderingContext } from "@rendering/RenderingContext";
import { EntityBuilder } from "./EntityBuilder";
import { createMockServices, type MockServicesOptions } from "./mockServices";

/**
 * Options for creating a PluginTestHarness
 */
export interface PluginTestHarnessOptions extends MockServicesOptions {
  /** Constructor arguments to pass to the plugin (default: []) */
  constructorArgs?: any[];
}

/**
 * PluginTestHarness - Complete plugin testing environment
 *
 * Provides comprehensive infrastructure for testing plugins in isolation
 * with automatic setup/teardown, mocking, event capture, and test utilities.
 *
 * Reduces test setup code by 80%+ by handling:
 * - Service bag creation and mocking
 * - Plugin registration
 * - System execution
 * - Event capture and assertions
 * - Entity creation and queries
 * - Cleanup
 *
 * @example
 * ```typescript
 * test('plugin registers systems', () => {
 *   const harness = PluginTestHarness.for(MyPlugin);
 *
 *   harness.expectSystemRegistered('PhysicsSystem');
 *   harness.expectSystemRegistered('RenderSystem');
 * });
 * ```
 *
 * @example
 * ```typescript
 * test('system updates entity position', async () => {
 *   const harness = PluginTestHarness.for(MyPlugin)
 *     .captureEvents('entity:moved');
 *
 *   harness.withEntities(builder => [
 *     builder.with(Position, { x: 0, y: 0, z: 0 })
 *            .with(Velocity, { x: 1, y: 0, z: 0 })
 *   ]);
 *
 *   await harness.tick(1000); // 1 second
 *
 *   const pos = harness.getComponent(Position);
 *   expect(pos?.x).toBeCloseTo(1);
 *   expect(harness.getEvents('entity:moved').length).toBeGreaterThan(0);
 * });
 * ```
 */
export class PluginTestHarness {
  private eventCaptures = new Map<string, any[]>();

  /**
   * @param plugin - The plugin instance being tested
   * @param world - World instance (from services)
   * @param services - Complete CoreServiceBag with mocked dependencies
   * @param eventBus - Event bus instance (from services)
   */
  constructor(
    public readonly plugin: ISimulationPlugin,
    public readonly world: World,
    public readonly services: CoreServiceBag,
    public readonly eventBus: any
  ) {}

  /**
   * Create test harness for a plugin class
   * Automatically mocks all dependencies
   *
   * @param PluginClass - Plugin constructor
   * @param options - Configuration options
   * @returns Configured test harness ready for testing
   *
   * @example
   * ```typescript
   * const harness = PluginTestHarness.for(MyPlugin, {
   *   constructorArgs: [someService],
   *   mockPhysics: false // Use real physics
   * });
   * ```
   */
  static for<T extends ISimulationPlugin>(PluginClass: new (...args: any[]) => T, options: PluginTestHarnessOptions = {}): PluginTestHarness {
    const { constructorArgs = [], ...mockOptions } = options;

    // Create mock services
    const services = createMockServices(mockOptions);
    const { world, eventBus } = services;

    // Instantiate plugin
    const plugin = new PluginClass(...constructorArgs);

    // Register plugin using preferred service bag path
    if (plugin.registerWithServices) {
      plugin.registerWithServices(services);
    } else {
      // Fallback to legacy registration if needed
      plugin.register(world as any, services.studio);
    }

    return new PluginTestHarness(plugin, world, services, eventBus);
  }

  /**
   * Add entities to the world using fluent builder pattern
   *
   * @param builderFn - Function that receives EntityBuilder and returns array of builders
   * @returns this harness for chaining
   *
   * @example
   * ```typescript
   * harness.withEntities(builder => [
   *   builder.with(Position, { x: 0, y: 0, z: 0 })
   *          .with(Velocity, { x: 1, y: 0, z: 0 }),
   *   builder.with(Position, { x: 5, y: 0, z: 0 })
   *          .with(Velocity, { x: -1, y: 0, z: 0 })
   * ]);
   * ```
   */
  withEntities(builderFn: (builder: typeof EntityBuilder) => EntityBuilder[]): this {
    const builders = builderFn(EntityBuilder);
    for (const builder of builders) {
      builder.build(this.world);
    }
    return this;
  }

  /**
   * Capture specific events for later assertions
   *
   * @param eventNames - Names of events to capture
   * @returns this harness for chaining
   *
   * @example
   * ```typescript
   * harness.captureEvents('collision:detected', 'entity:destroyed')
   *   .tick(100);
   *
   * expect(harness.getEvents('collision:detected').length).toBe(2);
   * ```
   */
  captureEvents(...eventNames: string[]): this {
    for (const eventName of eventNames) {
      const captures: any[] = [];
      this.eventCaptures.set(eventName, captures);

      this.eventBus.subscribe(eventName, (payload: any) => {
        captures.push(payload);
      });
    }
    return this;
  }

  /**
   * Get all captured events for a specific event name
   *
   * @param eventName - Name of the event
   * @returns Array of captured event payloads
   */
  getEvents(eventName: string): any[] {
    return this.eventCaptures.get(eventName) || [];
  }

  /**
   * Clear captured events
   */
  clearEvents(): void {
    for (const captures of this.eventCaptures.values()) {
      captures.length = 0;
    }
  }

  /**
   * Execute one simulation tick
   * Runs all plugin systems with the specified delta time
   *
   * @param dtMs - Delta time in milliseconds (default: 16ms = ~60fps)
   * @returns Promise that resolves when tick completes
   *
   * @example
   * ```typescript
   * await harness.tick(16); // One frame at 60fps
   * await harness.tick(1000); // One second
   * ```
   */
  async tick(dtMs: number = 16): Promise<void> {
    const systems = this.plugin.getSystems();
    const entities = this.world.getEntities();

    for (const system of systems) {
      system.execute(entities, dtMs);
    }
  }

  /**
   * Execute multiple simulation ticks
   *
   * @param count - Number of ticks to execute
   * @param dtMs - Delta time per tick in milliseconds (default: 16ms)
   * @returns Promise that resolves when all ticks complete
   *
   * @example
   * ```typescript
   * // Simulate 1 second at 60fps
   * await harness.tickMany(60, 16);
   * ```
   */
  async tickMany(count: number, dtMs: number = 16): Promise<void> {
    for (let i = 0; i < count; i++) {
      await this.tick(dtMs);
    }
  }

  /**
   * Find first entity that has a specific component
   *
   * @param ComponentClass - Component constructor to search for
   * @returns Entity with component, or undefined if not found
   *
   * @example
   * ```typescript
   * const movingEntity = harness.findEntity(Velocity);
   * expect(movingEntity).toBeDefined();
   * ```
   */
  findEntity<T extends Component>(ComponentClass: new (...args: any[]) => T): Entity | undefined {
    return this.world.getEntities().find((e) => e.hasComponent(ComponentClass as new () => T));
  }

  /**
   * Find all entities that have a specific component
   *
   * @param ComponentClass - Component constructor to search for
   * @returns Array of entities with component
   */
  findEntities<T extends Component>(ComponentClass: new (...args: any[]) => T): Entity[] {
    return this.world.getEntities().filter((e) => e.hasComponent(ComponentClass as new () => T));
  }

  /**
   * Get component from first matching entity
   * Convenience method combining findEntity + getComponent
   *
   * @param ComponentClass - Component constructor
   * @returns Component instance or undefined
   *
   * @example
   * ```typescript
   * const position = harness.getComponent(Position);
   * expect(position?.x).toBeCloseTo(5);
   * ```
   */
  getComponent<T extends Component>(ComponentClass: new (...args: any[]) => T): T | undefined {
    const entity = this.findEntity(ComponentClass);
    return entity?.getComponent(ComponentClass as new () => T) as T | undefined;
  }

  /**
   * Assert that a system with the given name was registered
   *
   * @param systemName - Name of the system class
   * @throws Error if system not found
   *
   * @example
   * ```typescript
   * harness.expectSystemRegistered('PhysicsSystem');
   * harness.expectSystemRegistered('ForceApplicationSystem');
   * ```
   */
  expectSystemRegistered(systemName: string): void {
    const systems = this.plugin.getSystems();
    const found = systems.some((s) => s.constructor.name === systemName);

    if (!found) {
      const registeredNames = systems.map((s) => s.constructor.name).join(", ");
      throw new Error(`Expected system '${systemName}' to be registered. ` + `Registered systems: [${registeredNames}]`);
    }
  }

  /**
   * Get the rendering context for renderer tests
   *
   * @returns Mocked RenderingContext
   */
  getRenderingContext(): RenderingContext {
    if (!this.services.renderingContext) {
      throw new Error("RenderingContext not available in services");
    }
    return this.services.renderingContext;
  }

  /**
   * Get the physics engine for physics tests
   *
   * @returns Mocked physics engine or undefined
   */
  getPhysicsEngine(): any {
    return this.services.physicsEngine;
  }

  /**
   * Add a single entity using EntityBuilder
   * Convenience method for adding one entity
   *
   * @param builderFn - Function that configures the builder
   * @returns Created entity
   *
   * @example
   * ```typescript
   * const ball = harness.addEntity(builder =>
   *   builder.with(Position, { x: 0, y: 5, z: 0 })
   *          .with(Velocity, { x: 0, y: -1, z: 0 })
   * );
   * ```
   */
  addEntity(builderFn: (builder: EntityBuilder) => EntityBuilder): Entity {
    const builder = builderFn(EntityBuilder.create());
    return builder.build(this.world);
  }

  /**
   * Get the plugin's parameter schema
   *
   * @returns Parameter schema or null
   */
  getParameterSchema(): any {
    return this.plugin.getParameterSchema();
  }

  /**
   * Check if an event was emitted at least once
   *
   * @param eventName - Name of the event
   * @returns true if event was emitted
   *
   * @example
   * ```typescript
   * harness.captureEvents('collision:detected');
   * await harness.tick();
   * expect(harness.hasEmittedEvent('collision:detected')).toBe(true);
   * ```
   */
  hasEmittedEvent(eventName: string): boolean {
    return this.getEvents(eventName).length > 0;
  }

  /**
   * Get count of entities in the world
   *
   * @returns Number of entities
   */
  getEntityCount(): number {
    return this.world.getEntities().length;
  }

  /**
   * Clear all entities from the world
   */
  clearEntities(): void {
    this.world.clear();
  }
}
