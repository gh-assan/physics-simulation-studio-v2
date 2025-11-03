import { Component } from "@core/Component";
import { EntityBuilder } from "@core/plugin-helpers/testing/EntityBuilder";
import { World } from "@core/World";

// Test components
class Position extends Component {
  constructor(
    public x: number = 0,
    public y: number = 0,
    public z: number = 0
  ) {
    super();
  }
}

class Velocity extends Component {
  constructor(
    public x: number = 0,
    public y: number = 0,
    public z: number = 0
  ) {
    super();
  }
}

class Mass extends Component {
  constructor(public value: number = 1) {
    super();
  }
}

class RequiredParams extends Component {
  constructor(
    public name: string,
    public id: number
  ) {
    super();
  }
}

describe("EntityBuilder", () => {
  let world: World;

  beforeEach(() => {
    world = new World();
  });

  describe("create()", () => {
    it("creates a new builder instance", () => {
      const builder = EntityBuilder.create();
      expect(builder).toBeInstanceOf(EntityBuilder);
    });

    it("creates independent builder instances", () => {
      const builder1 = EntityBuilder.create().with(Position, { x: 1 });
      const builder2 = EntityBuilder.create().with(Position, { x: 2 });

      const entity1 = builder1.build(world);
      const entity2 = builder2.build(world);

      expect(entity1.getComponent(Position)?.x).toBe(1);
      expect(entity2.getComponent(Position)?.x).toBe(2);
    });
  });

  describe("with()", () => {
    it("adds component with default values", () => {
      const entity = EntityBuilder.create().with(Position).build(world);

      const pos = entity.getComponent(Position);
      expect(pos).toBeDefined();
      expect(pos?.x).toBe(0);
      expect(pos?.y).toBe(0);
      expect(pos?.z).toBe(0);
    });

    it("adds component with specified values", () => {
      const entity = EntityBuilder.create().with(Position, { x: 1, y: 2, z: 3 }).build(world);

      const pos = entity.getComponent(Position);
      expect(pos?.x).toBe(1);
      expect(pos?.y).toBe(2);
      expect(pos?.z).toBe(3);
    });

    it("adds component with partial values (values spread in object key order)", () => {
      // Note: When using object notation, values are spread in the order they appear
      // So { x: 5, z: 10 } becomes new Position(5, 10) which sets x=5, y=10, z=0
      // For precise control, use array notation instead
      const entity = EntityBuilder.create().with(Position, { x: 5, z: 10 }).build(world);

      const pos = entity.getComponent(Position);
      expect(pos?.x).toBe(5);
      expect(pos?.y).toBe(10); // Second value goes to 'y' parameter
      expect(pos?.z).toBe(0); // 'z' gets default value
    });

    it("adds component with array of constructor args", () => {
      const entity = EntityBuilder.create().with(Position, [7, 8, 9]).build(world);

      const pos = entity.getComponent(Position);
      expect(pos?.x).toBe(7);
      expect(pos?.y).toBe(8);
      expect(pos?.z).toBe(9);
    });

    it("handles component with required parameters", () => {
      const entity = EntityBuilder.create().with(RequiredParams, { name: "test", id: 42 }).build(world);

      const comp = entity.getComponent(RequiredParams as any) as RequiredParams;
      expect(comp?.name).toBe("test");
      expect(comp?.id).toBe(42);
    });

    it("supports method chaining", () => {
      const builder = EntityBuilder.create().with(Position, { x: 1 }).with(Velocity, { x: 0.5 }).with(Mass, { value: 2 });

      expect(builder).toBeInstanceOf(EntityBuilder);

      const entity = builder.build(world);
      expect(entity.hasComponent(Position)).toBe(true);
      expect(entity.hasComponent(Velocity)).toBe(true);
      expect(entity.hasComponent(Mass)).toBe(true);
    });

    it("adds multiple different components", () => {
      const entity = EntityBuilder.create().with(Position, { x: 1, y: 2, z: 3 }).with(Velocity, { x: 0.5, y: 0, z: 0 }).with(Mass, { value: 10 }).build(world);

      expect(entity.hasComponent(Position)).toBe(true);
      expect(entity.hasComponent(Velocity)).toBe(true);
      expect(entity.hasComponent(Mass)).toBe(true);

      const pos = entity.getComponent(Position);
      const vel = entity.getComponent(Velocity);
      const mass = entity.getComponent(Mass);

      expect(pos?.x).toBe(1);
      expect(vel?.x).toBe(0.5);
      expect(mass?.value).toBe(10);
    });
  });

  describe("build()", () => {
    it("creates entity with all components", () => {
      const entity = EntityBuilder.create().with(Position, { x: 5 }).with(Velocity, { x: 1 }).build(world);

      expect(entity).toBeDefined();
      expect(entity.hasComponent(Position)).toBe(true);
      expect(entity.hasComponent(Velocity)).toBe(true);
    });

    it("adds entity to world", () => {
      const entity = EntityBuilder.create().with(Position).build(world);

      const entities = world.getEntities();
      expect(entities).toContain(entity);
      expect(entities.length).toBe(1);
    });

    it("creates unique entity IDs", () => {
      const entity1 = EntityBuilder.create().with(Position).build(world);
      const entity2 = EntityBuilder.create().with(Position).build(world);

      expect(entity1.id).not.toBe(entity2.id);
    });

    it("handles empty component list", () => {
      const entity = EntityBuilder.create().build(world);

      expect(entity).toBeDefined();
      expect(world.getEntities()).toContain(entity);
    });
  });

  describe("buildMany()", () => {
    it("creates multiple entities", () => {
      const entities = EntityBuilder.create().with(Position, { x: 1 }).buildMany(world, 5);

      expect(entities.length).toBe(5);
      expect(world.getEntities().length).toBe(5);
    });

    it("creates entities with same components", () => {
      const entities = EntityBuilder.create().with(Position, { x: 10, y: 20, z: 30 }).with(Velocity, { x: 1, y: 0, z: 0 }).buildMany(world, 3);

      for (const entity of entities) {
        expect(entity.hasComponent(Position)).toBe(true);
        expect(entity.hasComponent(Velocity)).toBe(true);

        const pos = entity.getComponent(Position);
        const vel = entity.getComponent(Velocity);

        expect(pos?.x).toBe(10);
        expect(pos?.y).toBe(20);
        expect(pos?.z).toBe(30);
        expect(vel?.x).toBe(1);
      }
    });

    it("creates entities with unique IDs", () => {
      const entities = EntityBuilder.create().with(Position).buildMany(world, 3);

      const ids = entities.map((e) => e.id);
      const uniqueIds = new Set(ids);

      expect(uniqueIds.size).toBe(3);
    });

    it("handles count of 0", () => {
      const entities = EntityBuilder.create().with(Position).buildMany(world, 0);

      expect(entities.length).toBe(0);
      expect(world.getEntities().length).toBe(0);
    });

    it("handles count of 1", () => {
      const entities = EntityBuilder.create().with(Position).buildMany(world, 1);

      expect(entities.length).toBe(1);
      expect(world.getEntities().length).toBe(1);
    });
  });

  describe("complex scenarios", () => {
    it("builds multiple entities with different configurations", () => {
      const entity1 = EntityBuilder.create().with(Position, { x: 0, y: 0, z: 0 }).with(Mass, { value: 1 }).build(world);

      const entity2 = EntityBuilder.create().with(Position, { x: 5, y: 0, z: 0 }).with(Velocity, { x: -1, y: 0, z: 0 }).build(world);

      expect(world.getEntities().length).toBe(2);
      expect(entity1.hasComponent(Mass)).toBe(true);
      expect(entity1.hasComponent(Velocity)).toBe(false);
      expect(entity2.hasComponent(Velocity)).toBe(true);
      expect(entity2.hasComponent(Mass)).toBe(false);
    });

    it("can be reused to create multiple entities", () => {
      const builder = EntityBuilder.create().with(Position, { x: 0, y: 5, z: 0 });

      const entity1 = builder.build(world);
      const entity2 = builder.build(world);

      expect(world.getEntities().length).toBe(2);
      expect(entity1.id).not.toBe(entity2.id);
      expect(entity1.getComponent(Position)?.y).toBe(5);
      expect(entity2.getComponent(Position)?.y).toBe(5);
    });

    it("handles complex nested data structures", () => {
      class ComplexComponent extends Component {
        constructor(public data: { nested: { value: number } }) {
          super();
        }
      }

      const entity = EntityBuilder.create()
        .with(ComplexComponent, { data: { nested: { value: 42 } } })
        .build(world);

      const comp = entity.getComponent(ComplexComponent as any) as ComplexComponent;
      expect(comp?.data.nested.value).toBe(42);
    });
  });

  describe("edge cases", () => {
    it("handles component with no constructor parameters", () => {
      class EmptyComponent extends Component {
        constructor() {
          super();
        }
      }

      const entity = EntityBuilder.create().with(EmptyComponent).build(world);

      expect(entity.hasComponent(EmptyComponent)).toBe(true);
    });

    it("handles component with optional parameters", () => {
      class OptionalComponent extends Component {
        constructor(
          public required: string,
          public optional?: number
        ) {
          super();
        }
      }

      const entity = EntityBuilder.create().with(OptionalComponent, { required: "test" }).build(world);

      const comp = entity.getComponent(OptionalComponent as any) as OptionalComponent;
      expect(comp?.required).toBe("test");
      expect(comp?.optional).toBeUndefined();
    });

    it("uses existing component instances directly when passed", () => {
      // Create component instances
      const pos = new Position(1, 2, 3);
      const vel = new Velocity(4, 5, 6);

      const entity = EntityBuilder.create().with(Position, pos).with(Velocity, vel).build(world);

      // Should use the exact same instances
      const posComponent = entity.getComponent(Position as any) as Position;
      const velComponent = entity.getComponent(Velocity as any) as Velocity;

      expect(posComponent).toBe(pos); // Same reference
      expect(velComponent).toBe(vel); // Same reference
      expect(posComponent?.x).toBe(1);
      expect(velComponent?.y).toBe(5);
    });

    it("allows mutation of passed component instances", () => {
      // This test validates that when you pass an instance and later mutate it,
      // the entity's component reflects the mutation
      const vel = new Velocity(1, 0, 0);
      const entity = EntityBuilder.create().with(Position, [0, 0, 0]).with(Velocity, vel).build(world);

      const velComponent = entity.getComponent(Velocity as any) as Velocity;
      expect(velComponent?.x).toBe(1);

      // Mutate the original instance
      vel.x = 10;
      vel.y = 20;

      // Entity should reflect the mutation (same reference)
      expect(velComponent?.x).toBe(10);
      expect(velComponent?.y).toBe(20);
    });
  });
});
