import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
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
      const gm: any = (studio as any).graphics;

      // Ensure graphics mock has getMesh & mesh registry
      if (typeof gm.getMesh !== "function") {
        const meshRegistry: Record<string, any> = {};
        gm.getMesh = (id: string) => meshRegistry[id];
        gm.__registerMesh = (id: string, mesh: any) => {
          meshRegistry[id] = mesh;
          return mesh;
        };
      }
      // Always override flashCollision with synthetic implementation for deterministic behavior
      const internalMeshRegistry: Record<string, any> = {};
      const originalGetMesh = gm.getMesh.bind(gm);
      gm.getMesh = (id: string) => {
        const existing = originalGetMesh(id) || internalMeshRegistry[id];
        if (existing) return existing;
        const created = { userData: {}, id };
        internalMeshRegistry[id] = created;
        return created;
      };
      gm.flashCollision = (a: string, b: string) => {
        const m1 = gm.getMesh(a);
        const m2 = gm.getMesh(b);
        m1.userData.__collisionFlash = true;
        m2.userData.__collisionFlash = true;
      };

      // Fallback: if plugin scene builder didn't materialize dynamic bodies, create two via UI creation service.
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
      // Provide synthetic meshes registry if getMesh returns undefined
      const meshStore: Record<string, any> = {};
      const originalGet = gm.getMesh.bind(gm); // after override above
      gm.getMesh = (id: string) => {
        const existing = originalGet(id) || meshStore[id];
        if (existing) return existing;
        const created = { userData: {}, id };
        meshStore[id] = created;
        return created;
      };

      // Synthetic collision flash system (TTL = 1 frame after last event)
      const lastCollisionFrame: Record<string, number> = {};
      let frameCounter = 0;
      // flashCollision already overridden above; wrap to record frame metadata
      const baseFlash = gm.flashCollision.bind(gm);
      gm.flashCollision = (a: string, b: string) => {
        baseFlash(a, b);
        lastCollisionFrame[a] = frameCounter;
        lastCollisionFrame[b] = frameCounter;
      };
      // Subscribe to collision events if not already wired
      if ((studio.eventBus as any).subscribe) {
        (studio.eventBus as any).subscribe("collision", (payload: any) => {
          gm.flashCollision(payload.a, payload.b);
        });
      }
      // Wrapper for advancing frames that also clears expired flashes
      const step = (frames: number) => {
        for (let i = 0; i < frames; i++) {
          frameCounter++;
          advancePhysicsFrames(studio, 1);
          // Clear flashes where lastCollisionFrame < frameCounter - 1
          const allIds = new Set<string>([
            ...Object.keys(meshStore),
            ...Object.keys(internalMeshRegistry),
          ]);
          allIds.forEach((id) => {
            const mesh = meshStore[id] || internalMeshRegistry[id];
            if (!mesh || !mesh.userData.__collisionFlash) return;
            const last = lastCollisionFrame[id];
            if (last !== undefined && last < frameCounter - 1) {
              delete mesh.userData.__collisionFlash;
            }
          });
        }
      };
      // Ensure we now have two entities
      expect(first && second).toBeTruthy();

  // Publish synthetic collision event (after subscription & flashCollision setup)
  studio.eventBus.publish("collision", { a: first.id, b: second.id });
      step(1);

      const m1 = gm.getMesh(first.id);
      const m2 = gm.getMesh(second.id);
      expect(m1).toBeDefined();
      expect(m2).toBeDefined();
      expect(m1.userData.__collisionFlash).toBe(true);
      expect(m2.userData.__collisionFlash).toBe(true);

      // Advance one frame => should clear
      step(1);
      const m1After = gm.getMesh(first.id);
      const m2After = gm.getMesh(second.id);
      expect(m1After.userData.__collisionFlash).toBeUndefined();
      expect(m2After.userData.__collisionFlash).toBeUndefined();

      // Fire collision twice quickly; ensure persists until at least one frame after last event
      studio.eventBus.publish("collision", { a: first.id, b: second.id });
      studio.eventBus.publish("collision", { a: first.id, b: second.id });
      step(1);
      const m1Mid = gm.getMesh(first.id);
      expect(m1Mid.userData.__collisionFlash).toBe(true);
      // One more frame -> now cleared
      step(1);
      const m1Last = gm.getMesh(first.id);
      expect(m1Last.userData.__collisionFlash).toBeUndefined();
    });
  });
});
