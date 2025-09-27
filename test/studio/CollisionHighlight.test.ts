import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Studio } from "@studio/Studio";
import { createDeterministicEntityCreationService } from "../helpers/entityCreationService";

/**
 * Collision Highlight Spec:
 * - When a 'collision' event (synthetic for now) is published with { a: id1, b: id2 }, both meshes receive a temporary flash flag.
 * - Flag stored on mesh.userData.__collisionFlash = true initially.
 * - After one subsequent render update cycle, flag is removed (auto-revert) IF no new collision for that mesh.
 * - If a new collision occurs before clearing, timer resets (we simulate by calling twice and ensuring still true).
 */

describe("Collision Highlighting", () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
    const testCreationService = createDeterministicEntityCreationService();
    (studio.ui as any).setEntityCreationService(testCreationService);
    await (studio as any).buildScene("tower", {
      rows: 1,
      blocksPerRow: 2,
      spacing: 1.2,
    });
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
    }
  });

  it("temporarily flashes collided meshes", async () => {
    const entities = studio.world.getEntities();
    const dynamic = entities.filter((e: any) => {
      const pb: any = e.getComponent(PhysicsBody as any);
      return pb && pb.mass !== Infinity;
    });
    expect(dynamic.length).toBeGreaterThanOrEqual(2);
    const first = dynamic[0];
    const second = dynamic[1];
    const gm: any = (studio as any).graphics;

    // Publish synthetic collision event
    studio.eventBus.publish("collision", { a: first.id, b: second.id });
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
    }

    const m1 = gm.getMesh(first.id);
    const m2 = gm.getMesh(second.id);
    expect(m1).toBeDefined();
    expect(m2).toBeDefined();
    expect(m1.userData.__collisionFlash).toBe(true);
    expect(m2.userData.__collisionFlash).toBe(true);

    // Advance one frame => should clear
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
    }
    const m1After = gm.getMesh(first.id);
    const m2After = gm.getMesh(second.id);
    expect(m1After.userData.__collisionFlash).toBeUndefined();
    expect(m2After.userData.__collisionFlash).toBeUndefined();

    // Fire collision twice quickly; ensure persists until at least one frame after last event
    studio.eventBus.publish("collision", { a: first.id, b: second.id });
    studio.eventBus.publish("collision", { a: first.id, b: second.id });
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
    }
    const m1Mid = gm.getMesh(first.id);
    expect(m1Mid.userData.__collisionFlash).toBe(true);
    // One frame -> still set? (since we only clear if no frame triggered after timer) We'll require two frames now
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
    }
    const m1Last = gm.getMesh(first.id);
    expect(m1Last.userData.__collisionFlash).toBeUndefined();
  });
});
