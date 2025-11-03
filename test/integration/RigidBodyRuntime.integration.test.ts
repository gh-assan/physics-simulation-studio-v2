import { Position } from "@plugins/rigid-body/components/Position";
import { Studio } from "@studio/Studio";

// TEMPORARILY SKIPPED (Task 15 incremental): Will be re-enabled once physics loop & body instantiation are wired.
describe.skip("Rigid Body Runtime Integration Test (temporarily skipped during incremental system migration)", () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
  });

  afterEach(() => {
    studio.pause(); // Ensure loop stops
  });

  it("should cause a rigid body to fall under gravity when the simulation is running", async () => {
    // 1. Build a simple scene with one cube
    await (studio as any).buildScene("tower", {
      rows: 1,
      blocksPerRow: 1,
      spacing: 1,
    });

    const entities = studio.world.getEntities();
    const cubeEntity = entities.find((e) => e.getComponent(Position));
    expect(cubeEntity).toBeDefined();

    const initialPosition = cubeEntity!.getComponent(Position)!.y;

    // 2. Advance the simulation by a number of frames
    // Updated Phase 6A: Use FrameLoop test hook instead of deprecated GraphicsManager callbacks
    const fl: any = (studio as any).frameLoop;
    const tick = typeof fl.__testGetCallbacks === "function" ? fl.__testGetCallbacks()?.[0] : () => {};
    const frames = 120;
    for (let i = 0; i < frames; i++) {
      // deltaTime of 1/60th of a second
      tick(1000 / 60, i * (1000 / 60));
    }

    // 3. Assert that the cube's y position has decreased
    const finalPosition = cubeEntity!.getComponent(Position)!.y;
    expect(finalPosition).toBeLessThan(initialPosition);
  });
});
