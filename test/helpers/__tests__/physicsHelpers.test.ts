import { advancePhysicsFrames } from "../physicsHelpers";
import { withStartedStudio } from "../studioLifecycle";

describe("physicsHelpers", () => {
  test("advancePhysicsFrames steps render orchestrator specified number of frames", async () => {
    await withStartedStudio(async (studio, { renderOrchestrator }) => {
      expect(renderOrchestrator.update).not.toHaveBeenCalled();
      advancePhysicsFrames(studio, 3);
      expect(renderOrchestrator.update).toHaveBeenCalledTimes(3);
    });
  });

  test("advancePhysicsFrames uses custom dt", async () => {
    await withStartedStudio(async (studio, { renderOrchestrator }) => {
      advancePhysicsFrames(studio, 2, 1 / 30);
      // Capture first call args to ensure dt passed through
      const firstCall = (renderOrchestrator.update as jest.Mock).mock.calls[0];
      // arg[1] should be dt
      expect(firstCall[1]).toBeCloseTo(1 / 30, 6);
    });
  });

    test("advancePhysicsFrames rejects invalid frame counts", async () => {
      await withStartedStudio(async (studio) => {
        expect(() => advancePhysicsFrames(studio, 0)).toThrow(
          /frames must be a positive integer/i,
        );
        expect(() => advancePhysicsFrames(studio, -2)).toThrow(
          /frames must be a positive integer/i,
        );
      });
    });
});
