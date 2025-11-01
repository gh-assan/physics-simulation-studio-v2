import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Studio } from "@studio/Studio";

// Task16: Verifies that after starting simulation, an entity with a real rapierBody
// has its ECS Position synchronized to the Rapier body's translation via PhysicsSystem pipeline.
// This should pass only when fallback integrator is no longer needed for rapier-backed entities.

describe("Integration: Transform Sync (Rapier -> ECS)", () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
    studio.pause();
  });

  afterEach(() => studio.pause());

  it("propagates rapierBody translation to ECS Position after frames", async () => {
    await (studio as any).buildScene("tower", {
      rows: 1,
      blocksPerRow: 1,
      spacing: 1,
    });
    const entity = studio.world.getEntities().find((e) => e.getComponent(PhysicsBody)?.rapierBody);
    expect(entity).toBeDefined();
    const pos = entity!.getComponent(Position)!;
    const startY = pos.y;
    // Start simulation through DOM pathway
    window.dispatchEvent(new Event("studio-start-simulation"));
    expect(studio.isPaused()).toBe(false);

    const fl: any = (studio as any).frameLoop;
    const cbs = typeof fl.__testGetCallbacks === "function" ? fl.__testGetCallbacks() : [];
    for (let i = 0; i < 180; i++) cbs.forEach((cb: any) => cb(1000 / 60, i * (1000 / 60)));

    const endY = pos.y;
    expect(endY).toBeLessThan(startY);
  });
});
