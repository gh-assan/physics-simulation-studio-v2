import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";

// These imports will fail until helpers are implemented
import {
  createRigidBodiesBatch,
  createRigidBodiesGrid,
  createRigidBodyEntity,
} from "../rigidBodyFactories";

describe("Rigid Body Factory Helpers (TDD)", () => {
  let world: World;

  beforeEach(() => {
    world = {
      addEntity: jest.fn(),
      getEntities: jest.fn().mockReturnValue([]),
      removeEntity: jest.fn(),
      clear: jest.fn(),
    } as any;
  });

  it("creates a single rigid body entity with defaults", () => {
    const e = createRigidBodyEntity(world, {});
    expect(e).toBeInstanceOf(Entity);
    const pos = e.getComponent(Position);
    const rot = e.getComponent(Rotation);
    const body = e.getComponent(PhysicsBody);
    expect(pos).toBeTruthy();
    expect(rot).toBeTruthy();
    expect(body).toBeTruthy();
    expect(world.addEntity).toHaveBeenCalledWith(e);
  });

  it("overrides mass/friction/restitution and position/rotation", () => {
    const e = createRigidBodyEntity(world, {
      mass: 5,
      friction: 0.2,
      restitution: 0.9,
      position: { x: 10, y: 20, z: 30 },
      rotation: { x: 0.5, y: 0.25, z: 0.1, w: 0.9 },
    });
    const body = e.getComponent(PhysicsBody)!;
    expect((body as any).mass).toBe(5);
    expect((body as any).friction).toBe(0.2);
    expect((body as any).restitution).toBe(0.9);
  });

  it("creates a batch of entities (count)", () => {
    const entities = createRigidBodiesBatch(world, { count: 5 });
    expect(entities).toHaveLength(5);
    expect(world.addEntity).toHaveBeenCalledTimes(5);
  });

  it("creates a grid of entities with spacing", () => {
    const grid = createRigidBodiesGrid(world, { x: 3, y: 2, z: 1, spacing: 2 });
    expect(grid).toHaveLength(3 * 2 * 1);
  });

  it("applies a transform function across batch", () => {
    const entities = createRigidBodiesBatch(world, {
      count: 3,
      map: (e, i) => {
        const body = e.getComponent(PhysicsBody)!;
        (body as any).customIndex = i; // annotate for test
      },
    });
    expect((entities[2].getComponent(PhysicsBody) as any).customIndex).toBe(2);
  });

  it("supports deterministic seed increments for grid mass variation", () => {
    const grid = createRigidBodiesGrid(world, {
      x: 2,
      y: 2,
      z: 1,
      baseMass: 1,
      massStep: 0.5,
    });
    const masses = grid.map((e) => (e.getComponent(PhysicsBody) as any).mass);
    // Order produced: (x=0,y=0), (x=0,y=1), (x=1,y=0), (x=1,y=1)
    expect(masses).toEqual([1, 1, 1.5, 1.5]);
  });
});
