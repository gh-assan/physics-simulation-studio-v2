/**
 * Unit tests for integration test helpers
 * TDD: Write tests first to define expected behavior
 */

// Import studioTestHarness to apply other mocks
import "../studioTestHarness";

import { Position } from "@plugins/rigid-body/components/Position";
import { Studio } from "@studio/Studio";
import { advanceFrames, createTowerTestScene, withIntegrationStudio } from "../integrationHelpers";

describe("integrationHelpers", () => {
  describe("withIntegrationStudio", () => {
    it("provides started studio and tick function", async () => {
      await withIntegrationStudio(async ({ studio, tick }) => {
        expect(studio).toBeInstanceOf(Studio);
        expect(typeof tick).toBe("function");
        expect(studio.isPaused()).toBe(true); // Should start paused
      });
    });

    it("properly cleans up studio after test", async () => {
      let studioRef: Studio;
      await withIntegrationStudio(async ({ studio }) => {
        studioRef = studio;
      });
      // Studio should be paused after cleanup
      expect(studioRef!.isPaused()).toBe(true);
    });

    it("handles test exceptions gracefully", async () => {
      await expect(
        withIntegrationStudio(async () => {
          throw new Error("Test error");
        })
      ).rejects.toThrow("Test error");
    });
  });

  describe("advanceFrames", () => {
    it("advances specified number of frames with default dt", async () => {
      await withIntegrationStudio(async ({ studio, tick }) => {
        studio.resume(); // Physics only steps when not paused
        const stepSpy = jest.spyOn(studio.physics as any, "step");

        advanceFrames(tick, 5);

        expect(stepSpy).toHaveBeenCalledTimes(5);
      });
    });

    it("uses custom dt when provided", async () => {
      await withIntegrationStudio(async ({ studio, tick }) => {
        studio.resume(); // Physics only steps when not paused
        const stepSpy = jest.spyOn(studio.physics as any, "step");

        advanceFrames(tick, 3, 1000 / 30); // 30 FPS

        expect(stepSpy).toHaveBeenCalledTimes(3);
      });
    });
  });

  describe("createTowerTestScene", () => {
    it("builds tower and returns first dynamic entity", async () => {
      await withIntegrationStudio(async ({ studio }) => {
        const entity = await createTowerTestScene(studio, {
          rows: 1,
          blocksPerRow: 1,
        });

        expect(entity).toBeDefined();
        expect(entity.getComponent(Position)).toBeDefined();
        const entities = studio.world.getEntities();
        expect(entities).toContain(entity);
      });
    });

    it("uses default tower configuration when not provided", async () => {
      await withIntegrationStudio(async ({ studio }) => {
        const entity = await createTowerTestScene(studio);

        expect(entity).toBeDefined();
        expect(studio.world.getEntities().length).toBeGreaterThan(0);
      });
    });

    it("throws error if no dynamic entities found", async () => {
      await withIntegrationStudio(async ({ studio }) => {
        // Mock buildScene to return no entities
        (studio as any).buildScene = jest.fn();
        jest.spyOn(studio.world, "getEntities").mockReturnValue([]);

        await expect(createTowerTestScene(studio)).rejects.toThrow("No dynamic entities found");
      });
    });
  });
});
