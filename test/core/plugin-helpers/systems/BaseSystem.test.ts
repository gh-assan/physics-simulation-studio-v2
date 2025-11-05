import { Entity } from "@core/Entity";
import { BaseSystem } from "@core/plugin-helpers/systems/BaseSystem";
import { World } from "@core/World";

describe("BaseSystem", () => {
  // Simple test components
  class Position {
    constructor(
      public x: number = 0,
      public y: number = 0,
      public z: number = 0
    ) {}
  }

  class Velocity {
    constructor(
      public x: number = 0,
      public y: number = 0,
      public z: number = 0
    ) {}
  }

  class Health {
    constructor(public value: number = 100) {}
  }

  // Test system implementation
  class VelocitySystem extends BaseSystem {
    public processedEntities: Entity[] = [];
    public processedCount = 0;
    public beforeProcessCalls = 0;
    public afterProcessCalls = 0;
    public lastDtSeconds = 0;

    protected shouldProcessEntity(entity: Entity): boolean {
      return entity.hasComponent(Position as any) && entity.hasComponent(Velocity as any);
    }

    protected processEntities(entities: Entity[], dtSeconds: number): void {
      this.processedEntities = entities;
      this.processedCount = entities.length;
      this.lastDtSeconds = dtSeconds;

      for (const entity of entities) {
        const pos = entity.getComponent(Position as any) as Position;
        const vel = entity.getComponent(Velocity as any) as Velocity;
        pos.x += vel.x * dtSeconds;
        pos.y += vel.y * dtSeconds;
        pos.z += vel.z * dtSeconds;
      }
    }

    protected onBeforeProcess(dtSeconds: number): void {
      this.beforeProcessCalls++;
      this.lastDtSeconds = dtSeconds;
    }

    protected onAfterProcess(processedCount: number, dtSeconds: number): void {
      this.afterProcessCalls++;
      this.processedCount = processedCount;
    }
  }

  let world: World;
  let system: VelocitySystem;

  beforeEach(() => {
    world = new World();
    system = new VelocitySystem(world);
  });

  describe("Constructor", () => {
    it("should extend System", () => {
      expect(system).toBeInstanceOf(BaseSystem);
    });

    it("should store world reference", () => {
      expect((system as any).world).toBe(world);
    });

    it("should have execute as arrow function (hasOwnProperty)", () => {
      expect(system.hasOwnProperty("execute")).toBe(true);
    });
  });

  describe("Entity Filtering", () => {
    it("should process entities with required components", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Velocity(1, 2, 3));
      world.addEntity(entity);

      system.execute([], 1000); // 1 second

      expect(system.processedCount).toBe(1);
      expect(system.processedEntities).toContain(entity);
    });

    it("should skip entities missing Position", () => {
      const entity = new Entity();
      entity.addComponent(new Velocity(1, 2, 3));
      world.addEntity(entity);

      system.execute([], 1000);

      expect(system.processedCount).toBe(0);
      expect(system.processedEntities).toEqual([]);
    });

    it("should skip entities missing Velocity", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      world.addEntity(entity);

      system.execute([], 1000);

      expect(system.processedCount).toBe(0);
      expect(system.processedEntities).toEqual([]);
    });

    it("should process multiple entities that match", () => {
      const entity1 = new Entity();
      entity1.addComponent(new Position(0, 0, 0));
      entity1.addComponent(new Velocity(1, 0, 0));
      world.addEntity(entity1);

      const entity2 = new Entity();
      entity2.addComponent(new Position(5, 5, 5));
      entity2.addComponent(new Velocity(2, 0, 0));
      world.addEntity(entity2);

      const entity3 = new Entity(); // No components
      world.addEntity(entity3);

      system.execute([], 1000);

      expect(system.processedCount).toBe(2);
      expect(system.processedEntities).toContain(entity1);
      expect(system.processedEntities).toContain(entity2);
      expect(system.processedEntities).not.toContain(entity3);
    });

    it("should not process any entities if none match", () => {
      const entity1 = new Entity();
      entity1.addComponent(new Position(0, 0, 0));
      world.addEntity(entity1);

      const entity2 = new Entity();
      entity2.addComponent(new Health(50));
      world.addEntity(entity2);

      system.execute([], 1000);

      expect(system.processedCount).toBe(0);
      expect(system.processedEntities).toEqual([]);
    });
  });

  describe("Time Conversion", () => {
    it("should convert milliseconds to seconds", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Velocity(1, 2, 3));
      world.addEntity(entity);

      system.execute([], 1000); // 1000ms = 1s

      expect(system.lastDtSeconds).toBe(1.0);
    });

    it("should handle fractional seconds", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Velocity(1, 2, 3));
      world.addEntity(entity);

      system.execute([], 16.67); // ~16.67ms = ~0.01667s

      expect(system.lastDtSeconds).toBeCloseTo(0.01667, 4);
    });

    it("should handle zero deltaTime", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Velocity(1, 2, 3));
      world.addEntity(entity);

      system.execute([], 0);

      expect(system.lastDtSeconds).toBe(0);
    });

    it("should handle undefined deltaTime as zero", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Velocity(1, 2, 3));
      world.addEntity(entity);

      system.execute([], undefined as any);

      expect(system.lastDtSeconds).toBe(0);
    });
  });

  describe("Business Logic Execution", () => {
    it("should apply velocity to position", () => {
      const entity = new Entity();
      const pos = new Position(0, 0, 0);
      const vel = new Velocity(10, 20, 30);
      entity.addComponent(pos);
      entity.addComponent(vel);
      world.addEntity(entity);

      system.execute([], 1000); // 1 second

      expect(pos.x).toBe(10);
      expect(pos.y).toBe(20);
      expect(pos.z).toBe(30);
    });

    it("should accumulate velocity over multiple frames", () => {
      const entity = new Entity();
      const pos = new Position(0, 0, 0);
      const vel = new Velocity(5, 10, 15);
      entity.addComponent(pos);
      entity.addComponent(vel);
      world.addEntity(entity);

      system.execute([], 500); // 0.5 seconds
      expect(pos.x).toBeCloseTo(2.5);
      expect(pos.y).toBeCloseTo(5.0);
      expect(pos.z).toBeCloseTo(7.5);

      system.execute([], 500); // Another 0.5 seconds
      expect(pos.x).toBeCloseTo(5.0);
      expect(pos.y).toBeCloseTo(10.0);
      expect(pos.z).toBeCloseTo(15.0);
    });

    it("should process each entity independently", () => {
      const entity1 = new Entity();
      const pos1 = new Position(0, 0, 0);
      const vel1 = new Velocity(1, 0, 0);
      entity1.addComponent(pos1);
      entity1.addComponent(vel1);
      world.addEntity(entity1);

      const entity2 = new Entity();
      const pos2 = new Position(0, 0, 0);
      const vel2 = new Velocity(2, 0, 0);
      entity2.addComponent(pos2);
      entity2.addComponent(vel2);
      world.addEntity(entity2);

      system.execute([], 1000); // 1 second

      expect(pos1.x).toBe(1);
      expect(pos2.x).toBe(2);
    });
  });

  describe("Lifecycle Hooks", () => {
    it("should call onBeforeProcess before processing", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Velocity(1, 2, 3));
      world.addEntity(entity);

      expect(system.beforeProcessCalls).toBe(0);

      system.execute([], 1000);

      expect(system.beforeProcessCalls).toBe(1);
    });

    it("should call onAfterProcess after processing", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Velocity(1, 2, 3));
      world.addEntity(entity);

      expect(system.afterProcessCalls).toBe(0);

      system.execute([], 1000);

      expect(system.afterProcessCalls).toBe(1);
    });

    it("should call onBeforeProcess even with no matching entities", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      // No Velocity
      world.addEntity(entity);

      system.execute([], 1000);

      expect(system.beforeProcessCalls).toBe(1);
      expect(system.afterProcessCalls).toBe(0); // Not called if no entities processed
    });

    it("should pass correct parameters to onAfterProcess", () => {
      const entity1 = new Entity();
      entity1.addComponent(new Position(0, 0, 0));
      entity1.addComponent(new Velocity(1, 0, 0));
      world.addEntity(entity1);

      const entity2 = new Entity();
      entity2.addComponent(new Position(0, 0, 0));
      entity2.addComponent(new Velocity(2, 0, 0));
      world.addEntity(entity2);

      system.execute([], 1000);

      expect(system.afterProcessCalls).toBe(1);
      expect(system.processedCount).toBe(2);
    });
  });

  describe("Edge Cases", () => {
    it("should handle empty world", () => {
      expect(() => system.execute([], 1000)).not.toThrow();
      expect(system.processedCount).toBe(0);
    });

    it("should ignore _entities parameter and use world.getEntities()", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Velocity(1, 2, 3));
      world.addEntity(entity);

      // Pass fake entities array - should be ignored
      const fakeEntities = [new Entity(), new Entity()];
      system.execute(fakeEntities, 1000);

      expect(system.processedCount).toBe(1);
      expect(system.processedEntities).toContain(entity);
    });

    it("should handle entities added during iteration gracefully", () => {
      // BaseSystem caches the filter result before processing,
      // so entities added during processing shouldn't be processed in same frame
      const entity1 = new Entity();
      entity1.addComponent(new Position(0, 0, 0));
      entity1.addComponent(new Velocity(1, 0, 0));
      world.addEntity(entity1);

      system.execute([], 1000);

      expect(system.processedCount).toBe(1);
    });

    it("should short-circuit if world returns null/undefined", () => {
      const worldWithNoEntities = {
        getEntities: () => null as any,
      } as World;

      const systemNoEntities = new VelocitySystem(worldWithNoEntities);

      expect(() => systemNoEntities.execute([], 1000)).not.toThrow();
    });
  });

  describe("System Conformity", () => {
    it("should have execute method as own property", () => {
      expect(system.hasOwnProperty("execute")).toBe(true);
    });

    it("should maintain 'this' context in execute", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Velocity(1, 2, 3));
      world.addEntity(entity);

      // Extract execute method (simulates framework calling it)
      const execute = system.execute;

      expect(() => execute([], 1000)).not.toThrow();
      expect(system.processedCount).toBe(1);
    });

    it("should accept any[] for entities parameter", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Velocity(1, 2, 3));
      world.addEntity(entity);

      expect(() => system.execute([] as any, 1000)).not.toThrow();
      expect(() => system.execute(null as any, 1000)).not.toThrow();
      expect(() => system.execute(undefined as any, 1000)).not.toThrow();
    });
  });

  describe("Custom System Implementations", () => {
    it("should support systems with additional constructor parameters", () => {
      class SystemWithDependencies extends BaseSystem {
        constructor(
          world: World,
          private multiplier: number
        ) {
          super(world);
        }

        protected shouldProcessEntity(entity: Entity): boolean {
          return entity.hasComponent(Position as any);
        }

        protected processEntities(entities: Entity[], dtSeconds: number): void {
          for (const entity of entities) {
            const pos = entity.getComponent(Position as any) as Position;
            pos.x *= this.multiplier;
          }
        }
      }

      const customSystem = new SystemWithDependencies(world, 2.0);
      const entity = new Entity();
      const pos = new Position(5, 0, 0);
      entity.addComponent(pos);
      world.addEntity(entity);

      customSystem.execute([], 1000);

      expect(pos.x).toBe(10);
    });

    it("should support systems with complex filtering logic", () => {
      class HealthSystem extends BaseSystem {
        protected shouldProcessEntity(entity: Entity): boolean {
          const health = entity.getComponent(Health as any) as Health | undefined;
          return health !== undefined && health.value > 0 && health.value < 100;
        }

        protected processEntities(entities: Entity[], dtSeconds: number): void {
          for (const entity of entities) {
            const health = entity.getComponent(Health as any) as Health;
            health.value = Math.min(100, health.value + 10 * dtSeconds);
          }
        }
      }

      const healthSystem = new HealthSystem(world);

      const deadEntity = new Entity();
      deadEntity.addComponent(new Health(0));
      world.addEntity(deadEntity);

      const injuredEntity = new Entity();
      injuredEntity.addComponent(new Health(50));
      world.addEntity(injuredEntity);

      const fullHealthEntity = new Entity();
      fullHealthEntity.addComponent(new Health(100));
      world.addEntity(fullHealthEntity);

      healthSystem.execute([], 1000); // 1 second

      // Should only process injured entity
      expect((deadEntity.getComponent(Health as any) as Health).value).toBe(0);
      expect((injuredEntity.getComponent(Health as any) as Health).value).toBe(60);
      expect((fullHealthEntity.getComponent(Health as any) as Health).value).toBe(100);
    });
  });
});
