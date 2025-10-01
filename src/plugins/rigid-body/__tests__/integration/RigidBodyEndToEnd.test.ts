import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { EVT_PHYSICS_FORCE_APPLIED, EVT_RUNTIME_PERF_STATS } from "@core/runtimeEvents";
import { World } from "@core/World";
import { ForcesQueue } from "@plugins/rigid-body/components/ForcesQueue";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { PhysicsQueryAdapter } from "@plugins/rigid-body/physics/PhysicsQueryAdapter";
import { ForceApplicationSystem } from "@plugins/rigid-body/systems/ForceApplicationSystem";
import { MetricsSamplerSystem } from "@plugins/rigid-body/systems/MetricsSamplerSystem";
import { PhysicsSystem } from "@plugins/rigid-body/systems/PhysicsSystem";

describe("RigidBody Integration: force -> physics -> collision -> metrics", () => {
  let world: World;
  let eventBus: ApplicationEventBus;
  let adapter: PhysicsQueryAdapter;
  let physicsSystem: PhysicsSystem;
  let forceSystem: ForceApplicationSystem;
  let metricsSystem: MetricsSamplerSystem;
  let physicsEngine: any;

  beforeEach(() => {
    world = {
      addEntity: jest.fn(),
      getEntities: jest.fn().mockReturnValue([]),
      addSystem: jest.fn(),
      getSystems: jest.fn().mockReturnValue([]),
      run: jest.fn(),
    } as any;
    eventBus = new ApplicationEventBus();
    adapter = new PhysicsQueryAdapter();
    physicsEngine = { step: jest.fn(), getWorld: jest.fn() };
    physicsSystem = new PhysicsSystem(physicsEngine, world as any, adapter as any, eventBus as any);
    forceSystem = new ForceApplicationSystem(world as any, eventBus as any);
    metricsSystem = new MetricsSamplerSystem(world as any, eventBus as any, {
      sampleEvery: 2,
    });
  });

  it("applies queued force, advances pseudo-physics, emits collision & enriched metrics", () => {
    // Entities: ground and falling
    const ground = new Entity();
    const gPos = new Position(0, 0, 0);
    const gRot = new Rotation(0, 0, 0, 1);
    const gBody = new PhysicsBody(1, 0.5, 0.1);
    ground.addComponent(gPos);
    ground.addComponent(gRot);
    ground.addComponent(gBody);

    const falling = new Entity();
    const fPos = new Position(0, 5, 0);
    const fRot = new Rotation(0, 0, 0, 1);
    const fBody = new PhysicsBody(1, 0.5, 0.1, undefined, 0.2, 0);
    (fBody as any).vx = 0;
    (fBody as any).vy = 0;
    (fBody as any).vz = 0;
    const fq = new ForcesQueue();
    fq.addImpulse({ x: 3, y: 0, z: 0 });
    falling.addComponent(fPos);
    falling.addComponent(fRot);
    falling.addComponent(fBody);
    falling.addComponent(fq);

    (world.getEntities as jest.Mock).mockReturnValue([ground, falling]);

    const forceEvents: any[] = [];
    const collisionEvents: any[] = [];
    const perfEvents: any[] = [];
    eventBus.subscribe(EVT_PHYSICS_FORCE_APPLIED, (e) => forceEvents.push(e));
    eventBus.subscribe("runtime-collision" as any, (e) => collisionEvents.push(e));
    eventBus.subscribe(EVT_RUNTIME_PERF_STATS, (e) => perfEvents.push(e));

    // Frame loop simulation
    for (let frame = 0; frame < 5; frame++) {
      // Force application first frame will consume impulse
      forceSystem.execute([], 16);

      // Simulate gravity by decreasing y until 0, then keep at 0
      if (fPos.y > 0) {
        fPos.y = Math.max(0, fPos.y - 2);
      }
      // Provide adapter active body snapshot (position sync)
      adapter.setActiveBodies([
        {
          entityId: falling.id,
          translation: {
            x: fPos.x + ((fBody as any).vx || 0),
            y: fPos.y,
            z: fPos.z,
          },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        {
          entityId: ground.id,
          translation: { x: gPos.x, y: gPos.y, z: gPos.z },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      ]);
      // Trigger a collision event exactly once when y hits 0
      if (fPos.y === 0 && collisionEvents.length === 0) {
        adapter.setCollisions([{ aEntityId: falling.id, bEntityId: ground.id, impulse: 5 }]);
      } else {
        adapter.setCollisions([]);
      }

      (physicsSystem as any).execute([], 16);
      (metricsSystem as any).execute([], 16);
      // Simulate Studio's performance-stats publication each frame
      eventBus.publish(EVT_RUNTIME_PERF_STATS, {
        fps: 60,
        frameTime: 16.6,
        totalFrames: frame + 1,
      });
    }

    // Assertions
    expect(forceEvents.length).toBeGreaterThan(0);
    const applied = forceEvents[0];
    expect(applied.applied.x).toBe(3);
    // Velocity changed and damping applied across frames (should be <= initial after some frames if damping acts)
    expect((fBody as any).vx).toBeGreaterThan(0);
    // Collision occurred once
    expect(collisionEvents.length).toBe(1);
    // Collision events are deduplicated with consistent ordering (smaller ID first)
    const collisionEvent = collisionEvents[0];
    const entityIds = [falling.id, ground.id].sort();
    expect(collisionEvent).toEqual(
      expect.objectContaining({
        a: entityIds[0],
        b: entityIds[1],
        impulse: expect.any(Number),
      })
    );
    // Metrics enriched at least once with bodyCount
    const enriched = perfEvents.find((e) => typeof e.bodyCount === "number");
    expect(enriched).toBeDefined();
    expect(enriched.bodyCount).toBe(2);
  });
});
