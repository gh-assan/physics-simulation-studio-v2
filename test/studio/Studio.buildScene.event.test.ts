import { SceneType } from "@interfaces/ISceneBuilder";
import { Studio } from "@studio/Studio";

// This test ensures that building a tower scene emits the expected 'demo-scene-built' event
// with a non-zero total entity count. It uses the real plugin registry path.

describe("Studio.buildScene event emission", () => {
  it("emits demo-scene-built when building tower scene", async () => {
    const studio = new Studio();
    await studio.start();
    // Skip if plugin registry not available (should not happen in normal runtime)
    const events: any[] = [];
    studio.eventBus.subscribe("demo-scene-built", (payload) =>
      events.push(payload),
    );

    const result = await studio.buildScene(SceneType.TOWER, {
      rows: 2,
      blocksPerRow: 3,
      spacing: 1.05,
      jitter: 0,
    });
    expect(result.success).toBe(true);
    expect(result.entityCount).toBeGreaterThanOrEqual(6); // minimal tower size
    expect(events.length).toBe(1);
    expect(events[0].total).toBe(result.entityCount);
  });
});
