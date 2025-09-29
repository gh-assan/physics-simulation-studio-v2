import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { installCollisionFlashTestSupport } from "../helpers/collisionFlashTestSupport";
import { advancePhysicsFrames } from "../helpers/physicsHelpers";
import { withStartedStudio } from "../helpers/studioLifecycle";

/**
 * Collision Highlight Spec:
 * - When a 'collision' event (synthetic for now) is published with { a: id1, b: id2 }, both meshes receive a temporary flash flag.
 * - Flag stored on mesh.userData.__collisionFlash = true initially.
 * - After one subsequent render update cycle, flag is removed (auto-revert) IF no new collision for that mesh.
 * - If a new collision occurs before clearing, timer resets (we simulate by calling twice and ensuring still true).
 */

describe("Collision Highlighting", () => {
  it("temporarily flashes collided meshes", async () => {
    await withStartedStudio(async (studio) => {
      // Build a small scene using existing studio API (mock harness handles creation service)
      await (studio as any).buildScene("tower", {
        rows: 1,
        blocksPerRow: 2,
        spacing: 1.2,
      });
      advancePhysicsFrames(studio, 1);

      const entities = studio.world.getEntities();
      const dynamic = entities.filter((e: any) => {
        const pb: any = e.getComponent(PhysicsBody as any);
        return pb && pb.mass !== Infinity;
      });
      let first = dynamic[0];
      let second = dynamic[1];
      // Fallback: if scene builder missed bodies, create via UI
      if (!first || !second) {
        const ui: any = (studio as any).ui;
        if (ui && typeof ui.createPhysicsObject === "function") {
          first = ui.createPhysicsObject({
            shape: "cube",
            size: { x: 1, y: 1, z: 1 },
            mass: 1,
            world: studio.world,
          });
          second = ui.createPhysicsObject({
            shape: "cube",
            size: { x: 1, y: 1, z: 1 },
            mass: 1,
            position: { x: 2, y: 0, z: 0 },
            world: studio.world,
          });
        }
      }
      expect(first && second).toBeTruthy();

      const { step, simulateCollision, getMesh } = installCollisionFlashTestSupport(studio, { ttlFrames: 1 });

      // Publish synthetic collision event; flag should be set immediately
      simulateCollision(first.id, second.id);
      const m1 = getMesh(first.id);
      const m2 = getMesh(second.id);
      expect(m1.userData.__collisionFlash).toBe(true);
      expect(m2.userData.__collisionFlash).toBe(true);

      // Advance one frame -> should clear (ttlFrames = 1 means cleared after next frame)
      step(1);
      const m1After = getMesh(first.id);
      const m2After = getMesh(second.id);
      expect(m1After.userData.__collisionFlash).toBeUndefined();
      expect(m2After.userData.__collisionFlash).toBeUndefined();

      // Two rapid collisions -> persists after first follow-up frame
      simulateCollision(first.id, second.id);
      simulateCollision(first.id, second.id);
      step(1);
      const m1Mid = getMesh(first.id);
      expect(m1Mid.userData.__collisionFlash).toBe(true);
      step(1);
      const m1Last = getMesh(first.id);
      expect(m1Last.userData.__collisionFlash).toBeUndefined();
    });
  });
});
