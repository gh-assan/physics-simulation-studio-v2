import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { PhysicsEngine } from "@core/PhysicsEngine";
import { World } from "@core/World";
import { Position } from "../../components/Position";
import { Velocity } from "../../components/Velocity";
import { PhysicsSystem } from "../../systems/PhysicsSystem";

// This test focuses on the ECS fallback (non-Rapier body) gravity integration path added to PhysicsSystem.
// It ensures velocity is altered by gravity over multiple frames and remains constant when gravity is zero.

describe("RigidBody PhysicsSystem Gravity Influence (ECS fallback)", () => {
  test("velocity accelerates under gravity and stays constant when gravity=0", () => {
    const physics = new PhysicsEngine();
    // Do not init Rapier; we are testing the non-rapier path.
    physics.setGravity({ x: 0, y: -10, z: 0 });

    const world = new World();
    const eventBus = new ApplicationEventBus();
    const system = new PhysicsSystem(
      physics as any,
      world as any,
      undefined,
      eventBus as any,
    );

    const e = new Entity();
    e.addComponent(new Position(0, 0, 0));
    e.addComponent(new Velocity(0, 0, 0));
    world.addEntity(e);

    const steps = 10;
    for (let i = 0; i < steps; i++) {
      system.execute([], 16); // ~16ms -> ~0.016s
    }

    const vel = e.getComponent(Velocity)!;
    // Expect downward acceleration: vy should be negative
    expect(vel.linearY).toBeLessThan(0);

    // Record value then zero out gravity and advance more steps; velocity should now continue integrating only previous value (no further acceleration)
    const vyAfterGravity = vel.linearY;
    physics.setGravity({ x: 0, y: 0, z: 0 });
    for (let i = 0; i < steps; i++) system.execute([], 16);
    const vyNoGravity = e.getComponent(Velocity)!.linearY;

    // Difference between values after turning off gravity should be small (allow minimal floating drift)
    expect(Math.abs(vyNoGravity - vyAfterGravity)).toBeLessThan(0.001);
  });
});
