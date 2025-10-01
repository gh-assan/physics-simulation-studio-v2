import { Velocity } from "@plugins/rigid-body/components/Velocity";
import { advancePhysicsFrames } from "../helpers/physicsHelpers";
import { createMockEntityService, installMiniVelocityRenderer, withStartedStudio } from "../helpers/studioLifecycle";

/**
 * Spec: Velocity Vector Visualization
 * - For each entity having Position, Rotation, Velocity components, a THREE.Line (or equivalent object) is created.
 * - Line direction matches velocity vector direction.
 * - Line length scales with velocity magnitude (simple proportional mapping: length = magnitude, clamped min 0, maybe cap not needed for test).
 * - Updating velocity updates line direction/length on subsequent render updates.
 * - Removing velocity component (or entity) removes the line.
 */

describe("Velocity Vector Visualization", () => {
  beforeEach(() => {
    // Ensure deterministic entity creation service for each test
    createMockEntityService(); // creation service wired inside withStartedStudio as well
  });

  it("renders and updates velocity vectors (smoke)", async () => {
    await withStartedStudio(async (studio) => {
      // Install mini velocity renderer explicitly (DI of components)
      installMiniVelocityRenderer(studio, {
        Position: require("@plugins/rigid-body/components/Position").Position,
        Rotation: require("@plugins/rigid-body/components/Rotation").Rotation,
        Velocity: require("@plugins/rigid-body/components/Velocity").Velocity,
      });
      const entity =
        studio.world.getEntities()[0] ||
        studio.ui.createPhysicsObject({
          shape: "cube",
          size: { x: 1, y: 1, z: 1 },
          mass: 1,
          friction: 0.5,
          restitution: 0.1,
          position: { x: 0, y: 0.5, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          world: studio.world,
        });

      // Ensure entity has required components (Position, Rotation pre-exist if created via UI)
      // Rely on creation service guarantees; sanity check entity exists
      expect(entity).toBeDefined();

      // Add a Velocity component if missing
      let vel = entity.getComponent(Velocity);
      if (!vel) {
        vel = entity.addComponent(new Velocity(1, 0, 0));
      } else {
        vel.linearX = 1;
        vel.linearY = 0;
        vel.linearZ = 0;
      }

      // Inject ECS world reference into scene for mini velocity renderer (decoupled interface)
      const sceneRef: any = (studio as any).graphics.getScene();
      sceneRef.__ecsWorldRef = studio.world;

      // Trigger renderer update to create line (two frames to allow creation + update)
      advancePhysicsFrames(studio, 1);
      advancePhysicsFrames(studio, 1);

      const scene: any = (studio as any).graphics.getScene();
      const vectorObj = scene.children.find((c: any) => c.userData && c.userData.__velocityVector === entity.id);
      expect(vectorObj).toBeDefined();

      const geom: any = vectorObj.geometry;
      const positions = geom.getAttribute?.("position");
      expect(positions).toBeDefined();
      const x1 = positions.getX(0);
      const y1 = positions.getY(0);
      const z1 = positions.getZ(0);
      const x2 = positions.getX(1);
      const y2 = positions.getY(1);
      const z2 = positions.getZ(1);
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dz = z2 - z1;
      const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
      expect(length).toBeCloseTo(1, 5);

      // Update velocity vector to new direction
      vel.linearX = 0;
      vel.linearY = 2;
      vel.linearZ = 0;
      advancePhysicsFrames(studio, 1);
      advancePhysicsFrames(studio, 1);

      const vectorObjUpdated = scene.children.find((c: any) => c.userData && c.userData.__velocityVector === entity.id);
      expect(vectorObjUpdated).toBeDefined();

      // Remove Velocity component and ensure line removed
      entity.removeComponent(Velocity as any);
      advancePhysicsFrames(studio, 1);
      advancePhysicsFrames(studio, 1);
      const removed = scene.children.find((c: any) => c.userData && c.userData.__velocityVector === entity.id);
      expect(removed).toBeUndefined();
    });
  });
});
