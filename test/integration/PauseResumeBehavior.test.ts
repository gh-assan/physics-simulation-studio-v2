import { Position } from "@plugins/rigid-body/components/Position";
import { Studio } from "@studio/Studio";
import { advanceStudioFrames } from "../helpers/integrationHelpers";

/**
 * Task 15 – Pause/Resume runtime behavior integration test
 * Tests that physics simulation correctly freezes during pause and resumes on unpause.
 *
 * PHASE 3 RE-ENABLEMENT (Task 37): Originally skipped due to assumed missing gravity implementation.
 * Investigation revealed SimulationStart.e2e.test.ts passes with gravity, so re-enabling to verify.
 */
describe("Runtime Pause/Resume Behavior (Task 15)", () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
  });

  afterEach(() => studio.pause());

  it("freezes motion while paused and resumes falling after resume", async () => {
    // Make the test deterministic: explicitly activate the Rigid Body plugin so a scene builder is available.
    const rb = studio.pluginRegistry.getPlugins().find((p: any) => p.getName?.().includes("Rigid Body"));
    expect(rb).toBeDefined();
    studio.eventBus.publish("plugin-changed" as any, { pluginName: rb!.getName() });
    await Promise.resolve();

    const result = await studio.buildScene("tower", {
      rows: 1,
      blocksPerRow: 1,
      spacing: 1,
    });
    expect(result.success).toBe(true);

    const entity = studio.world.getEntities().find((e) => e.getComponent(Position));
    expect(entity).toBeDefined();
    const posComp = entity!.getComponent(Position)!;
    const initialY = posComp.y;

    // Advance some frames while running
    advanceStudioFrames(studio, 90); // 1.5 seconds simulated

    const yAfterRun = posComp.y;

    // Expect some downward movement once implementation complete; currently y unchanged -> RED
    expect(yAfterRun).toBeLessThan(initialY);

    // Pause and advance more frames (should freeze)
    studio.pause();
    const yAtPause = posComp.y;
    advanceStudioFrames(studio, 60);
    expect(posComp.y).toBeCloseTo(yAtPause, 6);

    // Resume and ensure it continues to fall
    studio.resume();
    advanceStudioFrames(studio, 60);
    expect(posComp.y).toBeLessThan(yAtPause);
  });
});
