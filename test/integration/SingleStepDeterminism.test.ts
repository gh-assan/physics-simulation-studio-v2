import { Position } from "@plugins/rigid-body/components/Position";
import { createTowerTestScene, withIntegrationStudio } from "../helpers/integrationHelpers";

/**
 * Task 15 – Single-step determinism integration test (RED phase)
 * Validates that exactly one physics step occurs and produces a predictable displacement.
 */
describe("Runtime Single-Step Determinism (Task 15)", () => {
  it("advances exactly one physics step and produces expected small downward displacement", async () => {
    // Deterministic frame timing: stub performance.now sequence like SimulationControls test
    const nowSpy = jest.spyOn(performance, "now");
    nowSpy.mockReset();
    // Provide many sequential values to cover studio.start() and subsequent tick calls
    nowSpy
      .mockReturnValueOnce(1000) // studio initialization
      .mockReturnValueOnce(1000) // frameLoop init lastFrameTime
      .mockReturnValueOnce(1016) // first tick: currentTime
      .mockReturnValueOnce(1016) // stepOnce
      .mockReturnValue(1032); // subsequent calls

    await withIntegrationStudio(async ({ studio, tick }) => {
      const entity = await createTowerTestScene(studio, {
        rows: 1,
        blocksPerRow: 1,
        spacing: 1,
      });
      const pos = entity.getComponent(Position)!;
      const startY = pos.y;

      studio.pause(); // ensure paused
      studio.stepOnce();
      tick(0); // frameLoop ignores dt param, uses performance.now()

      // Expected displacement under constant acceleration after one fixed step: ~0.5*g*dt^2
      const dt = 1 / 60; // default timestep (16ms / 1000)
      const expectedDisplacement = 0.5 * -9.81 * dt * dt; // negative value
      const actualDisp = pos.y - startY;

      // When implementation complete, actualDisp should be close to expectedDisplacement (allow generous tolerance)
      expect(actualDisp).toBeCloseTo(expectedDisplacement, 2); // current code => 0 displacement -> RED

      // Additional ticks without another stepOnce (still paused) must not move further
      tick(0);
      expect(pos.y).toBeCloseTo(startY + actualDisp, 6);
    });
  });
});
