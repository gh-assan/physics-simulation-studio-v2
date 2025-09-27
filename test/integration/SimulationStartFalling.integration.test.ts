import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Studio } from "@studio/Studio";

// Task 16: This integration test focuses on verifying that after dispatching
// the DOM 'studio-start-simulation' event, an entity's Y position decreases under gravity
// over several simulated frames. It may initially FAIL if physics integration doesn't update Position.

describe("Integration: Simulation start triggers falling motion (Task 16)", () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
    studio.pause(); // Start from paused state; user must press Start.
  });

  afterEach(() => {
    studio.pause();
  });

  it("object falls after start event across multiple frames", () => {
    // Build a minimal tower (1 block) at some height
    (studio as any).buildScene("tower", {
      rows: 1,
      blocksPerRow: 1,
      spacing: 1,
    });
    const entities = studio.world.getEntities();
    const e = entities.find((ent) => {
      const pb: any = ent.getComponent(PhysicsBody as any);
      return ent.getComponent(Position) && pb && pb.mass !== Infinity;
    });
    expect(e).toBeDefined();
    const pos = e!.getComponent(Position)!;
    const initialY = pos.y;
    expect(studio.isPaused()).toBe(true);

    // Fire start simulation event (DOM path)
    window.dispatchEvent(new Event("studio-start-simulation"));
    expect(studio.isPaused()).toBe(false);

    // Manually invoke frames; rely on existing render callback list
    const gm: any = (studio as any).graphics;
    const renderers = Array.isArray(gm.renderCallbacks)
      ? gm.renderCallbacks.slice()
      : [];

    for (let i = 0; i < 180; i++) {
      // simulate ~3 seconds at 60 FPS
      renderers.forEach((cb: any) => cb(1 / 60));
    }

    const finalY = pos.y;
    // Expect Y to have decreased due to gravity
    expect(finalY).toBeLessThan(initialY);
  });
});
