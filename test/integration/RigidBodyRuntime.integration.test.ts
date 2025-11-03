import { Position } from "@plugins/rigid-body/components/Position";
import { Studio } from "@studio/Studio";
import { advanceStudioFrames } from "../helpers/integrationHelpers";

/**
 * Rigid Body Runtime Integration Test
 * Validates that rigid bodies fall under gravity during simulation.
 *
 * PHASE 3 RE-ENABLEMENT (Task 37): Originally skipped due to assumed missing gravity implementation.
 * Investigation revealed SimulationStart.e2e.test.ts passes with gravity, so re-enabling to verify.
 */
describe("Rigid Body Runtime Integration Test", () => {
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

    // 2. Advance the simulation by 120 frames (~2 seconds at 60 FPS)
    advanceStudioFrames(studio, 120);

    // 3. Assert that the cube's y position has decreased
    const finalPosition = cubeEntity!.getComponent(Position)!.y;
    expect(finalPosition).toBeLessThan(initialPosition);
  });
});
