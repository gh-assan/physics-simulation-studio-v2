import { Component } from "@core/Component";
import { Entity } from "@core/Entity";
import { World } from "@core/World";

class TestPosition extends Component {
  constructor(
    public x: number,
    public y: number,
  ) {
    super();
  }
}
class TestTag extends Component {
  constructor(public label: string) {
    super();
  }
}

// Extend entity for test registration convenience (we assume addComponent already works)

describe("World Removal & Serialization (Phase 4)", () => {
  let world: World;
  beforeEach(() => {
    world = new World();
  });

  function makeEntity(i: number): Entity {
    const e = new Entity();
    e.addComponent(new TestPosition(i, i * 2));
    e.addComponent(new TestTag("e" + i));
    world.addEntity(e);
    return e;
  }

  test("removeEntity removes only specified entity", () => {
    const e1 = makeEntity(1);
    const e2 = makeEntity(2);
    const e3 = makeEntity(3);
    world.removeEntity(e2.id);
    const ids = (world.getEntities() as any[]).map((e) => e.id);
    expect(ids).toContain(e1.id);
    expect(ids).toContain(e3.id);
    expect(ids).not.toContain(e2.id);
  });

  test("clear removes all entities", () => {
    makeEntity(1);
    makeEntity(2);
    expect((world.getEntities() as any[]).length).toBeGreaterThan(0);
    world.clear();
    expect((world.getEntities() as any[]).length).toBe(0);
  });

  test("serialize and deserialize round-trip", () => {
    const e1 = makeEntity(5);
    const _e2 = makeEntity(7);
    const snapshot = world.serialize();
    expect(snapshot.entities.length).toBe(2);
    // Clear and restore
    world.clear();
    expect(world.serialize().entities.length).toBe(0);
    world.deserialize(snapshot, {
      // Component factory map
      TestPosition: (data: any) => new TestPosition(data.x, data.y),
      TestTag: (data: any) => new TestTag(data.label),
    });
    const after = world.serialize();
    expect(after.entities.length).toBe(2);
    // Validate restored values
    const entitySnapshot = after.entities.find((e: any) => e.id === e1.id)!;
    const pos = entitySnapshot.components.find(
      (c: any) => c.type === "TestPosition",
    );
    expect(pos).toBeDefined();
    expect((pos as any).data.x).toBe(5);
  });
});
