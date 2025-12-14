import { System } from "@core/System";
import { withIntegrationStudio } from "@test/helpers/integrationHelpers";

describe("Core step loop", () => {
  it("advances World systems when resumed (and does not when paused)", async () => {
    await withIntegrationStudio(async ({ studio, tick }) => {
      let runs = 0;
      let lastDeltaMs: number | undefined;

      class CounterSystem extends System {
        execute(_entities: any[], delta: number): void {
          runs++;
          lastDeltaMs = delta;
        }
      }

      (studio as any).world.addSystem(new CounterSystem());

      // Paused baseline: core step should early-return and not run systems.
      studio.pause();
      tick(16.67);
      expect(runs).toBe(0);

      // Resumed: one frame should run systems exactly once.
      studio.resume();
      tick(16.67);
      expect(runs).toBe(1);
      expect(lastDeltaMs).toBeGreaterThan(0);
      expect(lastDeltaMs!).toBeCloseTo(16.67, 3);
    });
  });
});
