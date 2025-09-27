import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { PhysicsEngine } from "@core/PhysicsEngine";
import { World } from "@core/World";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { PhysicsQueryAdapter } from "@plugins/rigid-body/physics/PhysicsQueryAdapter";
import { PhysicsSystem } from "@plugins/rigid-body/systems/PhysicsSystem";

describe("PhysicsSystem", () => {
  let physicsEngine: PhysicsEngine;
  let world: World;
  let physicsSystem: PhysicsSystem;
  let eventBus: ApplicationEventBus;
  let adapter: PhysicsQueryAdapter;

  beforeEach(() => {
    physicsEngine = {
      step: jest.fn(),
      getWorld: jest.fn(),
    } as unknown as PhysicsEngine; // Cast to unknown first to bypass private property checks

    world = {
      addEntity: jest.fn(),
      getEntities: jest.fn().mockReturnValue([]),
      addSystem: jest.fn(),
      getSystems: jest.fn().mockReturnValue([]),
      run: jest.fn(),
    } as unknown as World; // Cast to unknown first to bypass private property checks
    eventBus = new ApplicationEventBus();
    adapter = new PhysicsQueryAdapter();
    physicsSystem = new PhysicsSystem(
      physicsEngine,
      world,
      adapter as any,
      eventBus as any,
    );
  });

  it("should call physicsEngine.step on system execute", () => {
    (physicsSystem as any).execute([], 16);
    expect(physicsEngine.step).toHaveBeenCalled();
  });

  it("syncs transforms from underlying rapier bodies to ECS components", () => {
    const e = new Entity();
    const pos = new Position(0, 0, 0);
    const rot = new Rotation(0, 0, 0, 1);
    // Provide a rapierBody stub with translation()/rotation()
    const rapierBody = {
      translation: () => ({ x: 5, y: 2, z: -3 }),
      rotation: () => ({ x: 0, y: 0, z: 0, w: 1 }),
    };
    const body = new PhysicsBody(1, 0.5, 0.1, rapierBody as any);
    e.addComponent(pos);
    e.addComponent(rot);
    e.addComponent(body);
    (world.getEntities as jest.Mock).mockReturnValue([e]);
    (physicsSystem as any).execute([], 16);
    expect({ x: pos.x, y: pos.y, z: pos.z }).toEqual({ x: 5, y: 2, z: -3 });
    expect({ x: rot.x, y: rot.y, z: rot.z, w: rot.w }).toEqual({
      x: 0,
      y: 0,
      z: 0,
      w: 1,
    });
  });

  it("publishes collision events from physics engine collisions", () => {
    const a = new Entity();
    const b = new Entity();
    adapter.setCollisions([{ aEntityId: a.id, bEntityId: b.id, impulse: 10 }]);
    const spy = jest.fn();
    (eventBus as any).subscribe &&
      (eventBus as any).subscribe("collision", spy);
    (physicsSystem as any).execute([], 16);

    // Verify collision event was published with consistent entity ordering
    expect(spy).toHaveBeenCalledTimes(1);
    const callArgs = spy.mock.calls[0][0];
    expect(callArgs.impulse).toBe(10);
    // Both entities should be present (order is normalized by deduplication)
    expect([callArgs.a, callArgs.b]).toContain(a.id);
    expect([callArgs.a, callArgs.b]).toContain(b.id);
  });

  it("applies linear & angular damping to velocities (conceptual - placeholder)", () => {
    const e = new Entity();
    const pos = new Position(0, 0, 0);
    const rot = new Rotation(0, 0, 0, 1);
    const body = new PhysicsBody(1, 0.5, 0.1, undefined, 0.5, 0.25);
    (body as any).vx = 10;
    (body as any).vy = 0;
    (body as any).vz = 0;
    (body as any).avx = 4;
    (body as any).avy = 0;
    (body as any).avz = 0;
    e.addComponent(pos);
    e.addComponent(rot);
    e.addComponent(body);
    (world.getEntities as jest.Mock).mockReturnValue([e]);
    (physicsSystem as any).execute([], 16);
    expect((body as any).vx).toBeLessThan(10); // Should decay
    expect((body as any).avx).toBeLessThan(4);
  });
});
