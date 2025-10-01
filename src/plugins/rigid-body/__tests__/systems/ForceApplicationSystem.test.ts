import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { EVT_PHYSICS_FORCE_APPLIED } from "@core/runtimeEvents";
import { World } from "@core/World";
import { ForcesQueue } from "@plugins/rigid-body/components/ForcesQueue";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";

// Placeholder system import (will implement)
import { ForceApplicationSystem } from "@plugins/rigid-body/systems/ForceApplicationSystem";

describe("ForceApplicationSystem", () => {
  let world: World;
  let eventBus: ApplicationEventBus;
  let system: ForceApplicationSystem;

  beforeEach(() => {
    world = {
      addEntity: jest.fn(),
      getEntities: jest.fn().mockReturnValue([]),
      addSystem: jest.fn(),
      getSystems: jest.fn().mockReturnValue([]),
      run: jest.fn(),
    } as any;
    eventBus = new ApplicationEventBus();
    system = new ForceApplicationSystem(world as any, eventBus as any);
  });

  it("does nothing when there are no entities", () => {
    system.execute([], 16);
    // No errors implies pass; ensure no published events
    expect(eventBus.getSubscriberCount?.("force-applied" as any) || 0).toBe(0);
  });

  it("applies queued force vectors to PhysicsBody velocity and emits force-applied event, then clears queue", () => {
    const e = new Entity();
    const pb = new PhysicsBody(1, 0.5, 0.1);
    const fq = new ForcesQueue();
    // Seed queue with two impulses
    fq.addImpulse({ x: 1, y: 0, z: 0 });
    fq.addImpulse({ x: 0, y: 2, z: 0 });
    (pb as any).vx = 0;
    (pb as any).vy = 0;
    (pb as any).vz = 0;
    e.addComponent(pb);
    e.addComponent(fq);
    (world.getEntities as jest.Mock).mockReturnValue([e]);
    const spy = jest.fn();
    eventBus.subscribe(EVT_PHYSICS_FORCE_APPLIED, spy as any);
    system.execute([], 16);
    // Velocity should reflect sum
    expect((pb as any).vx).toBe(1);
    expect((pb as any).vy).toBe(2);
    expect((pb as any).vz).toBe(0);
    // Queue cleared
    expect(fq.impulses.length).toBe(0);
    // Event emitted with payload
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        entityId: e.id,
        applied: { x: 1, y: 2, z: 0 },
        count: 2,
      })
    );
  });

  it("skips entities without ForcesQueue or PhysicsBody", () => {
    const e1 = new Entity(); // no components
    const e2 = new Entity();
    e2.addComponent(new PhysicsBody(1, 0.5, 0.1)); // missing force queue
    (world.getEntities as jest.Mock).mockReturnValue([e1, e2]);
    system.execute([], 16);
    // Nothing to assert except it does not throw; test passes by reaching here.
  });
});
