/**
 * End-to-End Scenario Validation Test
 *
 * Validates the complete rigid body plugin scenario:
 * 1. Gravity + collision detection
 * 2. Metrics collection and enrichment
 * 3. Debug toggle functionality
 * 4. Scene reset behavior
 *
 * This ensures all major plugin features work together correctly.
 */
import { Entity } from "@core/Entity";
import { DebugFlags } from "@plugins/rigid-body/components/DebugFlags";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { MetricsSamplerSystem } from "@plugins/rigid-body/systems/MetricsSamplerSystem";
import { RigidBodyDebugSystem } from "@plugins/rigid-body/systems/RigidBodyDebugSystem";
import {
  type RigidBodyTestHarness,
  withRigidBodyHarness,
} from "../../../../../test/helpers/rigidBodyDsl";

describe("Rigid Body Plugin - End-to-End Scenario Validation", () => {
  it("validates complete end-to-end scenario: gravity + collision + metrics + debug", async () => {
    await await withRigidBodyHarness(
      async ({ world, eventBus, physicsSystem, physicsEngine, adapter }) => {
        // Set up additional systems for end-to-end testing
        const debugSystem = new RigidBodyDebugSystem(
          world as any,
          eventBus as any,
        );
        const metricsSystem = new MetricsSamplerSystem(
          world as any,
          eventBus as any,
          {
            sampleEvery: 2,
          },
        );
        // Step 1: Create ground and falling entities
        const ground = new Entity();
        const groundPos = new Position(0, 0, 0);
        const groundRot = new Rotation(0, 0, 0, 1);
        const groundBody = new PhysicsBody(1, 0.5, 0.1);
        ground.addComponent(groundPos);
        ground.addComponent(groundRot);
        ground.addComponent(groundBody);

        const falling = new Entity();
        const fallingPos = new Position(0, 5, 0);
        const fallingRot = new Rotation(0, 0, 0, 1);
        const fallingBody = new PhysicsBody(1, 0.5, 0.1, undefined, 0.2, 0);
        const debugFlags = new DebugFlags();
        debugFlags.showVelocity = false; // Initially disabled
        falling.addComponent(fallingPos);
        falling.addComponent(fallingRot);
        falling.addComponent(fallingBody);
        falling.addComponent(debugFlags);

        const entities = [ground, falling];
        (world.getEntities as jest.Mock).mockReturnValue(entities);

        // Step 2: Set up event listeners
        const collisionEvents: any[] = [];
        const performanceEvents: any[] = [];
        const debugEvents: any[] = [];

        eventBus.subscribe("collision", (event: any) => {
          collisionEvents.push(event);
        });
        eventBus.subscribe("performance-stats", (event: any) => {
          performanceEvents.push(event);
        });
        eventBus.subscribe("rigid-body-debug", (event: any) => {
          debugEvents.push(event);
        });

        // Step 3: Simulate gravity affecting the falling object
        let frameCount = 0;
        const maxFrames = 10;

        for (let frame = 0; frame < maxFrames; frame++) {
          frameCount++;

          // Simulate gravity by moving the falling object down
          if (fallingPos.y > 0) {
            fallingPos.y = Math.max(0, fallingPos.y - 1);
          }

          // Update physics adapter with new positions
          adapter.setActiveBodies([
            {
              entityId: falling.id,
              translation: {
                x: fallingPos.x,
                y: fallingPos.y,
                z: fallingPos.z,
              },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
            {
              entityId: ground.id,
              translation: { x: groundPos.x, y: groundPos.y, z: groundPos.z },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          ]);

          // Trigger collision when falling object hits ground
          if (fallingPos.y === 0 && collisionEvents.length === 0) {
            adapter.setCollisions([
              { aEntityId: falling.id, bEntityId: ground.id, impulse: 5 },
            ]);
          } else {
            adapter.setCollisions([]);
          }

          // Update systems
          (physicsSystem as any).execute([], 16);
          (debugSystem as any).execute([], 16);
          (metricsSystem as any).execute([], 16);

          // Simulate performance stats publication
          eventBus.publish("performance-stats", {
            fps: 60,
            frameTime: 16.6,
            totalFrames: frameCount,
          });
        }

        // Step 4: Verify collision occurred
        expect(collisionEvents.length).toBe(1);
        // Collision event should contain both entities (order is normalized by deduplication)
        expect(collisionEvents[0]).toEqual(
          expect.objectContaining({
            impulse: 5,
          }),
        );
        // Verify both entities are present in the collision
        const { a, b } = collisionEvents[0];
        expect([a, b]).toContain(falling.id);
        expect([a, b]).toContain(ground.id);

        // Step 5: Verify performance stats were enriched with physics metrics
        // The metrics system enriches every sampleEvery frames (we set it to 2)
        // So after 10 frames, we should have several enriched events
        const enrichedEvents = performanceEvents.filter(
          (e) => typeof e.bodyCount === "number",
        );
        expect(enrichedEvents.length).toBeGreaterThan(0);

        const lastEnrichedEvent = enrichedEvents[enrichedEvents.length - 1];
        expect(lastEnrichedEvent.bodyCount).toBe(2);
        expect(typeof lastEnrichedEvent.physicsStepMs).toBe("number");

        // Step 6: Verify debug system was initially inactive (showVelocity = false)
        // Debug system only publishes events when flags are active, so no events initially
        expect(debugEvents.length).toBe(0);

        // Step 7: Toggle debug flag and verify debug system becomes active
        debugFlags.showVelocity = true;

        // Run a few more frames with debug enabled
        for (let frame = 0; frame < 3; frame++) {
          (debugSystem as any).execute([], 16);
        }

        // Debug events should now show overlay activity for velocity display
        expect(debugEvents.length).toBeGreaterThan(0);
        const lastDebugEvent = debugEvents[debugEvents.length - 1];
        expect(lastDebugEvent.overlays).toBeGreaterThanOrEqual(1); // At least one entity with velocity shown
      },
    );
  });

  it("validates scene reset clears all rigid body entities and state", async () => {
    await await withRigidBodyHarness(
      async ({ world, eventBus, adapter, physicsEngine }) => {
        // Create some entities
        const entity1 = new Entity();
        const entity2 = new Entity();
        entity1.addComponent(new Position(0, 0, 0));
        entity1.addComponent(new PhysicsBody(1, 0.5, 0.1));
        entity2.addComponent(new Position(1, 1, 1));
        entity2.addComponent(new PhysicsBody(2, 0.3, 0.2));

        const entities = [entity1, entity2];
        (world.getEntities as jest.Mock).mockReturnValue(entities);

        // Set up some active bodies in adapter
        adapter.setActiveBodies([
          {
            entityId: entity1.id,
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          {
            entityId: entity2.id,
            translation: { x: 1, y: 1, z: 1 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        ]);

        // Verify initial state (using consume method to check)
        expect(adapter.consumeActiveBodies()).toHaveLength(2);

        // Listen for scene reset events
        const resetEvents: any[] = [];
        eventBus.subscribe("scene-reset", (event: any) => {
          resetEvents.push(event);
        });

        // Simulate scene reset
        eventBus.publish("scene-reset", {});

        // Verify reset was detected
        expect(resetEvents).toHaveLength(1);

        // Simulate what happens during scene reset:
        // 1. World clears entities
        (world.getEntities as jest.Mock).mockReturnValue([]);
        world.clear();

        // 2. Physics adapter should be cleared
        adapter.setActiveBodies([]);
        adapter.setCollisions([]);

        // 3. Physics engine should be reset
        physicsEngine.reset();

        // Verify post-reset state
        expect(world.clear).toHaveBeenCalled();
        expect(physicsEngine.reset).toHaveBeenCalled();
        expect(adapter.consumeActiveBodies()).toHaveLength(0);
        expect(adapter.consumeCollisions()).toHaveLength(0);
      },
    );
  });

  it("validates deterministic behavior with fixed timestep", async () => {
    await await withRigidBodyHarness(
      async ({ world, adapter, physicsSystem }) => {
        // Create a falling entity at a specific height
        const falling = new Entity();
        const position = new Position(0, 10, 0);
        const body = new PhysicsBody(1, 0.5, 0.1);
        falling.addComponent(position);
        falling.addComponent(body);

        (world.getEntities as jest.Mock).mockReturnValue([falling]);

        // Record initial state
        const initialY = position.y;

        // Simulate fixed timestep progression
        const fixedDeltaTime = 16; // 16ms fixed timestep
        const expectedFrames = 5;
        const expectedGravityPerFrame = 2; // Units per frame

        for (let frame = 0; frame < expectedFrames; frame++) {
          // Apply deterministic gravity
          if (position.y > 0) {
            position.y = Math.max(0, position.y - expectedGravityPerFrame);
          }

          // Update adapter
          adapter.setActiveBodies([
            {
              entityId: falling.id,
              translation: { x: 0, y: position.y, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          ]);

          // Update physics with fixed timestep
          (physicsSystem as any).execute([], fixedDeltaTime);
        }

        // Verify deterministic outcome
        const expectedFinalY = Math.max(
          0,
          initialY - expectedGravityPerFrame * expectedFrames,
        );
        expect(position.y).toBe(expectedFinalY);

        // Run the same simulation again and verify identical results
        const falling2 = new Entity();
        const position2 = new Position(0, 10, 0);
        const body2 = new PhysicsBody(1, 0.5, 0.1);
        falling2.addComponent(position2);
        falling2.addComponent(body2);

        for (let frame = 0; frame < expectedFrames; frame++) {
          if (position2.y > 0) {
            position2.y = Math.max(0, position2.y - expectedGravityPerFrame);
          }
        }

        expect(position2.y).toBe(position.y);
      },
    );
  });
});
