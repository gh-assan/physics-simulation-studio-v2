import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { advancePhysicsFrames } from "../helpers/physicsHelpers";
import { installSelectionHighlightTestSupport } from "../helpers/selectionHighlightTestSupport";
import { withStartedStudio } from "../helpers/studioLifecycle";

/**
 * Selection Highlight spec:
 * - Selecting an entity toggles mesh highlight flag; previous selection unhighlights.
 */

describe("Selection Highlight", () => {
  it("highlights selected entity mesh and unhighlights previous", async () => {
    await withStartedStudio(async (studio) => {
      try {
        await (studio as any).buildScene("tower", {
          rows: 1,
          blocksPerRow: 2,
          spacing: 1.2,
        });
      } catch {
        /* optional */
      }
      advancePhysicsFrames(studio, 1, 0);
      const world = studio.world;
      let dynamic = world.getEntities().filter((e: any) => {
        const pb: any = e.getComponent(PhysicsBody as any);
        return pb && pb.mass !== Infinity;
      });
      if (dynamic.length < 2) {
        const ui: any = (studio as any).ui;
        ui.createPhysicsObject?.({
          shape: "cube",
          size: { x: 1, y: 1, z: 1 },
          mass: 1,
          world,
        });
        ui.createPhysicsObject?.({
          shape: "cube",
          size: { x: 1, y: 1, z: 1 },
          mass: 1,
          position: { x: 2, y: 0, z: 0 },
          world,
        });
        dynamic = world.getEntities().filter((e: any) => {
          const pb: any = e.getComponent(PhysicsBody as any);
          return pb && pb.mass !== Infinity;
        });
      }
      expect(dynamic.length).toBeGreaterThan(1);
      const [first, second] = dynamic;

      const { select, getMesh } = installSelectionHighlightTestSupport(
        studio,
        dynamic.map((d) => d.id),
      );

      // Pre-conditions
      expect(getMesh(first.id).userData.__highlighted).not.toBe(true);
      expect(getMesh(second.id).userData.__highlighted).not.toBe(true);

      select(first.id);
      expect(getMesh(first.id).userData.__highlighted).toBe(true);
      expect(getMesh(second.id).userData.__highlighted).toBe(false);

      select(second.id);
      expect(getMesh(first.id).userData.__highlighted).toBe(false);
      expect(getMesh(second.id).userData.__highlighted).toBe(true);
    });
  });
});
