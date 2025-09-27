import { Component } from "@core/Component";
import { Entity } from "@core/Entity";
import { World } from "@core/World";

class Position extends Component {
  constructor(
    public x: number,
    public y: number,
    public z: number,
  ) {
    super();
  }
}
class Rotation extends Component {
  constructor(
    public x: number,
    public y: number,
    public z: number,
    public w: number,
  ) {
    super();
  }
}
class Velocity extends Component {
  constructor(
    public vx: number,
    public vy: number,
    public vz: number,
  ) {
    super();
  }
}

describe("World Enriched Serialization (expected FAIL until implementation)", () => {
  let world: World;
  beforeEach(() => {
    world = new World();
  });

  function makeEntity(i: number): Entity {
    const e = new Entity();
    e.addComponent(new Position(i, i + 1, i + 2));
    e.addComponent(new Rotation(0, 0, 0, 1));
    e.addComponent(new Velocity(i * 0.1, i * 0.2, i * 0.3));
    world.addEntity(e);
    return e;
  }

  it("round-trips all component data and types", () => {
    const e1 = makeEntity(2);
    const e2 = makeEntity(4);
    const snap = world.serialize();
    // Expect each entity to have 3 component entries
    const entry = snap.entities.find((e) => e.id === e1.id)!;
    expect(entry.components.length).toBe(3); // may fail if current serialize misses some

    // Clear & restore
    world.clear();
    world.deserialize(snap, {
      Position: (d: any) => new Position(d.x, d.y, d.z),
      Rotation: (d: any) => new Rotation(d.x, d.y, d.z, d.w),
      Velocity: (d: any) => new Velocity(d.vx, d.vy, d.vz),
    });
    const after = world.serialize();
    const restored = after.entities.find((e) => e.id === e2.id)!;
    const vel = restored.components.find((c) => c.type === "Velocity");
    expect(vel).toBeDefined();
    expect((vel as any).data.vy).toBeCloseTo(4 * 0.2); // ensures numeric fidelity
  });
});
