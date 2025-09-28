import { advancePhysicsFrames } from "../physicsHelpers";
import type { RigidBodyTestHarness } from "../rigidBodyDsl";
import { withStartedStudio } from "../studioLifecycle";

// Local requires of component classes (kept indirect to avoid core->plugin coupling in DSL)
const Position = require("@plugins/rigid-body/components/Position").Position;
const Rotation = require("@plugins/rigid-body/components/Rotation").Rotation;
const Velocity = require("@plugins/rigid-body/components/Velocity").Velocity;
const Shape = require("@plugins/rigid-body/components/Shape").Shape;
const components = { Position, Rotation, Velocity, Shape };

/**
 * TDD Spec for rigidBodyDsl helper
 * --------------------------------
 * Goals:
 *  - provide createRigidBody({ shape, position?, rotation?, mass?, restitution?, friction? }) returning the entity
 *  - helper auto-fills sensible defaults (cube 1x1x1 at origin, mass=1, friction=0.5, restitution=0.1)
 *  - addVelocity(entity, { x,y,z }) adds or updates Velocity component
 *  - applyImpulse(entity, { x,y,z }) stores transient impulse (for now we simulate via directly adjusting Velocity)
 *  - after stepping frames via advancePhysicsFrames, position should reflect velocity change (smoke)
 */

describe("rigidBodyDsl helper (TDD)", () => {
  it("creates a rigid body with defaults and applies velocity", async () => {
    await withStartedStudio(async (studio) => {
      // Intentionally import lazily to get failing test first: helper not implemented yet
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const dsl = require("../rigidBodyDsl");
      expect(typeof dsl.createRigidBody).toBe("function");
      const entity = dsl.createRigidBody(studio, {}, components);
      expect(entity).toBeDefined();

      // Should have position & rotation components
      const pos = entity.getComponent?.(Position);
      const rot = entity.getComponent?.(
        require("@plugins/rigid-body/components/Rotation").Rotation,
      );
      expect(pos).toBeDefined();
      expect(rot).toBeDefined();
      expect(pos.x).toBeCloseTo(0);

      dsl.addVelocity(entity, { x: 1, y: 0, z: 0 }, components);
      advancePhysicsFrames(studio, 3);
      // After advancing frames, position.x should have moved (mock physics path relies on our mini renderer / integrator assumptions)
      expect(pos.x).toBeGreaterThan(0);
    });
  });

  it.skip("allows overriding mass and shape size", async () => {
    await withStartedStudio(async (studio) => {
      const dsl = require("../rigidBodyDsl");
      expect(typeof dsl.createRigidBody).toBe("function");
      const entity = dsl.createRigidBody(
        studio,
        { shape: { type: "sphere", radius: 0.5 }, mass: 10 },
        components,
      );
      expect(entity).toBeDefined();
      const shape = entity.getComponent?.(Shape);
      expect(shape?.type).toBe("sphere");
      expect(shape?.radius).toBe(0.5);

      // Mass test is deferred (mass not directly exposed on a component yet)
      // but this shows config override works
    });
  });

  it.skip("applies impulse by adjusting velocity", async () => {
    await withStartedStudio(async (studio) => {
      const dsl = require("../rigidBodyDsl");
      const entity = dsl.createRigidBody(studio, {}, components);
      dsl.applyImpulse(entity, { x: 5, y: 0, z: 0 }, components);

      const vel = entity.getComponent?.(Velocity);
      expect(vel?.x).toBe(5); // For now, impulse directly modifies velocity
    });
  });

  it("provides withRigidBodyHarness for validation tests", async () => {
    const dsl = require("../rigidBodyDsl");
    expect(typeof dsl.withRigidBodyHarness).toBe("function");

    await dsl.withRigidBodyHarness(async (harness: RigidBodyTestHarness) => {
      expect(harness).toBeDefined();
      expect(harness.world).toBeDefined();
      expect(harness.eventBus).toBeDefined();
      expect(harness.adapter).toBeDefined();
      expect(harness.physicsEngine).toBeDefined();
      expect(harness.physicsSystem).toBeDefined();

      // Verify mocked physics engine properties
      expect(harness.physicsEngine.world).toBeDefined();
      expect(harness.physicsEngine.initialized).toBe(true);
      expect(harness.physicsEngine.timestep).toBe(1 / 60);
      expect(harness.physicsEngine.gravity).toEqual({ x: 0, y: -9.81, z: 0 });
    });
  });
});
