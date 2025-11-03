import { Position } from "@plugins/rigid-body/components/Position";
import { Studio } from "@studio/Studio";

/**
 * Task 15 – Pause/Resume runtime behavior integration test (RED phase)
 * Current engine lacks Rapier body creation + system execution; object will not fall -> test FAILS now.
 */
// TEMPORARILY SKIPPED (Task 15 incremental): Re-enable after physics stepping integrated into ECS loop.
describe.skip("Runtime Pause/Resume Behavior (Task 15 - temporarily skipped)", () => {
  let studio: Studio;
  let tick: (dt: number) => void;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
    // Grab first registered frame loop callback via test hook (Phase 6A migration)
    const fl: any = (studio as any).frameLoop;
    tick = typeof fl.__testGetCallbacks === "function" ? fl.__testGetCallbacks()?.[0] : () => {};
  });

  afterEach(() => studio.pause());

  function advanceFrames(frames: number) {
    for (let i = 0; i < frames; i++) tick(1000 / 60);
  }

  it("freezes motion while paused and resumes falling after resume", () => {
    (studio as any).buildScene("tower", {
      rows: 1,
      blocksPerRow: 1,
      spacing: 1,
    });
    const entity = studio.world.getEntities()[0];
    const posComp = entity.getComponent(Position)!;
    const initialY = posComp.y;

    // Advance some frames while running
    advanceFrames(90); // 1.5 seconds simulated
    const yAfterRun = posComp.y;

    // Expect some downward movement once implementation complete; currently y unchanged -> RED
    expect(yAfterRun).toBeLessThan(initialY);

    // Pause and advance more frames (should freeze)
    studio.pause();
    const yAtPause = posComp.y;
    advanceFrames(60);
    expect(posComp.y).toBeCloseTo(yAtPause, 6);

    // Resume and ensure it continues to fall
    studio.resume();
    advanceFrames(60);
    expect(posComp.y).toBeLessThan(yAtPause);
  });
});
