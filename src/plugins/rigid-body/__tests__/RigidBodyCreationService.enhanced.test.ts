import { World } from "@core/World";
import { DebugFlags } from "@plugins/rigid-body/components/DebugFlags";
import { ForcesQueue } from "@plugins/rigid-body/components/ForcesQueue";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Shape } from "@plugins/rigid-body/components/Shape";
import { RigidBodyCreationService } from "@plugins/rigid-body/RigidBodyCreationService";

// NOTE: These tests are written BEFORE enhancements exist (TDD). They will fail initially.

describe("RigidBodyCreationService Enhancements (planned)", () => {
  let service: RigidBodyCreationService;
  let world: World;

  beforeEach(() => {
    service = new RigidBodyCreationService();
    world = new World();
  });

  function createBaseParams(overrides: Partial<any> = {}) {
    return {
      shape: "cube" as "cube" | "sphere" | "cylinder",
      size: { x: 2, y: 2, z: 2 },
      mass: 1,
      friction: 0.5,
      restitution: 0.1,
      linearDamping: 0,
      angularDamping: 0,
      position: { x: 0, y: 5, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      spawnCount: 1,
      world,
      ...overrides,
    };
  }

  it("creates a single entity with Shape & PhysicsBody & default ForcesQueue not present (lazy)", () => {
    const e = service.createPhysicsObject(
      createBaseParams({ spawnCount: undefined }),
    );
    expect(e.getComponent(Shape as any)).toBeDefined();
    expect(e.getComponent(PhysicsBody as any)).toBeDefined();
    // ForcesQueue is optional; not automatically added unless future requirement
    expect(e.getComponent(ForcesQueue)).toBeUndefined();
  });

  it("creates multiple entities when spawnCount > 1 and returns first (planned API)", () => {
    const params = createBaseParams({ spawnCount: 3 });
    const first = service.createPhysicsObject(params);
    const entities = world.getEntities();
    expect(entities.length).toBeGreaterThanOrEqual(3);
    expect(first).toBe(entities[0]);
  });

  it("applies damping fields to PhysicsBody if provided", () => {
    const e = service.createPhysicsObject(
      createBaseParams({ linearDamping: 0.25, angularDamping: 0.5 }),
    );
    const pb = e.getComponent(PhysicsBody as any) as any;
    expect(pb.linearDamping).toBe(0.25);
    expect(pb.angularDamping).toBe(0.5);
  });

  it("defaults size for cube if missing", () => {
    const e = service.createPhysicsObject(
      createBaseParams({ size: undefined }),
    );
    const shape = e.getComponent(Shape as any) as any;
    expect(shape.size).toEqual({ x: 1, y: 1, z: 1 });
  });

  it("throws for invalid spawnCount (<=0)", () => {
    expect(() =>
      service.createPhysicsObject(createBaseParams({ spawnCount: 0 })),
    ).toThrow(/spawnCount/i);
  });

  it("throws for unsupported shape kind", () => {
    expect(() =>
      service.createPhysicsObject(
        createBaseParams({ shape: "pyramid" } as any),
      ),
    ).toThrow(/unsupported/i);
  });

  it("creates sphere when radius provided and sets Shape.radius", () => {
    const e = service.createPhysicsObject(
      createBaseParams({ shape: "sphere", size: undefined, radius: 2 }),
    );
    const shape = e.getComponent(Shape as any) as any;
    expect(shape.radius).toBe(2);
  });

  it("preserves provided mass for sphere (Task23)", () => {
    const e = service.createPhysicsObject(
      createBaseParams({
        shape: "sphere",
        size: undefined,
        radius: 1.25,
        mass: 7,
      }),
    );
    const pb = e.getComponent(PhysicsBody as any) as any;
    expect(pb.mass).toBe(7);
  });

  it("creates cylinder when radius & height provided", () => {
    const e = service.createPhysicsObject(
      createBaseParams({
        shape: "cylinder",
        size: undefined,
        radius: 0.5,
        height: 3,
      }),
    );
    const shape = e.getComponent(Shape as any) as any;
    expect(shape.radius).toBe(0.5);
    expect(shape.height).toBe(3);
  });

  it("throws if sphere missing radius", () => {
    expect(() =>
      service.createPhysicsObject(
        createBaseParams({
          shape: "sphere",
          size: undefined,
          radius: undefined,
        }),
      ),
    ).toThrow(/radius/i);
  });

  it("throws if cylinder missing dimensions", () => {
    expect(() =>
      service.createPhysicsObject(
        createBaseParams({
          shape: "cylinder",
          size: undefined,
          radius: 1,
          height: undefined,
        }),
      ),
    ).toThrow(/height/i);
  });

  it("adds DebugFlags component only if explicitly requested (future flag)", () => {
    // current behavior: not added automatically
    const e = service.createPhysicsObject(createBaseParams());
    expect(e.getComponent(DebugFlags as any)).toBeUndefined();
  });
});
