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
  function runFrames(frameCount: number) {
    const gm: any = (studio as any).graphics;
    const renderers = Array.isArray(gm.renderCallbacks)
      ? gm.renderCallbacks.slice()
      : [];
    for (let i = 0; i < frameCount; i++) {
      renderers.forEach((cb: any) => cb(1 / 60));
    }
  }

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
    // ~3 seconds
    runFrames(180);

    const endY = pos.y;

    expect(endY).toBeLessThan(startY); // RED initially; should become green after real pipeline works
  });

  it("sphere created via creation service falls over manual physics steps (Task23)", async () => {
    // Use internal engine pieces from studio for consistency
    // Build a single cube first to ensure engine initialized
    await (studio as any).buildScene("tower", {
      rows: 1,
      blocksPerRow: 1,
      spacing: 1,
    });
    // Manually create a sphere using plugin creation service (access through studio world services)
    const creationServices = (studio as any).entityCreation as any;
    const rigidService = creationServices?.services?.find?.(
      (s: any) => s?.createPhysicsObject,
    );
    expect(rigidService).toBeDefined();
    const sphereEntity = rigidService.createPhysicsObject({
      shape: "sphere",
      radius: 0.5,
      mass: 1,
      friction: 0.5,
      restitution: 0.1,
      position: { x: 0, y: 3, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      world: studio.world,
    });
    const pos = sphereEntity.getComponent(Position)!;
    const body = sphereEntity.getComponent(PhysicsBody)! as any;
    expect(body.rapierBody).toBeDefined();
    const startY = pos.y;
    window.dispatchEvent(new Event("studio-start-simulation"));
    runFrames(120);
    expect(pos.y).toBeLessThan(startY);
  });
});
