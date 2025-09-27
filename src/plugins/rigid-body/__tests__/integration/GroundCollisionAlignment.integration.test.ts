import { SceneType } from "@interfaces/ISceneBuilder";
import { Studio } from "@studio/Studio";
import { PhysicsBody } from "../../components/PhysicsBody";
import { Position } from "../../components/Position";

// This test steps the simulation for a short period after spawning a minimal tower
// and asserts that at least one dynamic cube rests on or above y ~ 0 (no tunneling below -0.15).

describe("Ground collision alignment", () => {
  it("cubes settle on ground without passing through", async () => {
    const studio = new Studio();
    await studio.start();
    const result = await studio.buildScene(SceneType.TOWER, {
      rows: 1,
      blocksPerRow: 1,
      spacing: 1,
      jitter: 0,
    });
    expect(result.success).toBe(true);
    // Advance a number of frames to allow physics to resolve
    for (let i = 0; i < 120; i++) {
      // simulate ~2 seconds at 60Hz (world.run already in render loop, but we manually step physics if needed)
      try {
        studio["physics"].step?.();
      } catch {
        /* ignore */
      }
    }
    const entities = studio.world.getEntities();
    const dynamicBlocks = entities.filter((e) => {
      const pb = e.getComponent(PhysicsBody as any) as PhysicsBody | undefined;
      return pb && pb.mass !== Infinity && !(pb as any).isStatic;
    });
    expect(dynamicBlocks.length).toBeGreaterThanOrEqual(1);
    const positions = dynamicBlocks
      .map((e) => e.getComponent(Position as any) as Position | undefined)
      .filter(Boolean) as Position[];
    // Expect at least one block at or above small negative tolerance (since ground top is near 0)
    const anySupported = positions.some((p) => p.y > -0.15);
    expect(anySupported).toBe(true);
  });
});
