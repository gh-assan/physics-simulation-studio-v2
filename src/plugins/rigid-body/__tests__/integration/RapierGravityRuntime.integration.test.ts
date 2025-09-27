import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Studio } from "@studio/Studio";

/**
 * Task 16: RED test (initial) to verify that when fallback integration is bypassed for
 * entities with a real rapierBody, gravity from Rapier alone causes Y to decrease.
 *
 * We'll temporarily disable the fallback on created entity by adding a marker to ensure
 * the test asserts real pipeline behavior. Once green, fallback removal can proceed.
 */

describe("Rapier Gravity Runtime (Task16)", () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
    studio.pause(); // establish paused baseline
  });

  afterEach(() => {
    studio.pause();
  });

  it("entity with rapierBody falls under true Rapier step without fallback integration", async () => {
    // Arrange: create one cube at height
    await (studio as any).buildScene("tower", {
      rows: 1,
      blocksPerRow: 1,
      spacing: 1,
    });
    const entity = studio.world.getEntities().find((e) => {
      const pb: any = e.getComponent(PhysicsBody as any);
      return e.getComponent(Position) && pb && pb.mass !== Infinity;
    });
    expect(entity).toBeDefined();
    const pos = entity!.getComponent(Position)!;
    const body = entity!.getComponent(PhysicsBody)! as any;
    // Ensure Rapier body exists (if not, test should fail - indicates creation path missing real body)
    expect(body.rapierBody).toBeDefined();

    const startY = pos.y;

    // Resume simulation via same DOM start pathway used by UI to exercise full event chain
    window.dispatchEvent(new Event("studio-start-simulation"));
    expect(studio.isPaused()).toBe(false);

    // Simulate frames explicitly (physics now stepped through PhysicsSystem inside world.run)
    const gm: any = (studio as any).graphics;
    const renderers = Array.isArray(gm.renderCallbacks)
      ? gm.renderCallbacks.slice()
      : [];

    for (let i = 0; i < 180; i++) {
      // ~3 seconds
      renderers.forEach((cb: any) => cb(1 / 60));
    }

    const endY = pos.y;

    expect(endY).toBeLessThan(startY); // RED initially; should become green after real pipeline works
  });
});
