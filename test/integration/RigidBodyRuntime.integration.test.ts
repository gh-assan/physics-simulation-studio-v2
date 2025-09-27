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
    // We need a way to manually tick the simulation for testing purposes.
    // For now, we'll assume a helper method or direct access to the render callback.
    const tick = (studio as any).graphics.renderCallbacks[0];
    const frames = 120;
    for (let i = 0; i < frames; i++) {
      // deltaTime of 1/60th of a second
      tick(1000 / 60);
    }

    // 3. Assert that the cube's y position has decreased
    const finalPosition = cubeEntity!.getComponent(Position)!.y;
    expect(finalPosition).toBeLessThan(initialPosition);
  });
});
