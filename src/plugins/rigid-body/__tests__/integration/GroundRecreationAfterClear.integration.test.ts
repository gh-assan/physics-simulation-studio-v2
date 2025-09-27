import { SceneType } from "@interfaces/ISceneBuilder";
import { Studio } from "@studio/Studio";
import { PhysicsBody } from "../../components/PhysicsBody";
import { Position } from "../../components/Position";

function countGround(world: any) {
  return world.getEntities().filter((e: any) => {
    if ((e as any).__rbGround) return true; // explicit tag from ensureGroundPlane
    const pos = e.getComponent?.(Position as any);
    const body = e.getComponent?.(PhysicsBody as any);
    return (
      pos &&
      Math.abs(pos.y) < 0.0001 &&
      body &&
      (body.mass === Infinity || (body as any).isStatic)
    );
  }).length;
}

describe("Ground recreation after world clear", () => {
  it("recreates ground automatically after manual world.clear()", async () => {
    const studio = new Studio();
    await studio.start();
    const result = await studio.buildScene(SceneType.TOWER, {
      rows: 1,
      blocksPerRow: 1,
      spacing: 1,
      jitter: 0,
    });
    expect(result.success).toBe(true);
    // Allow a few frames for any deferred ground ensure logic
    for (let i = 0; i < 3 && countGround(studio.world) === 0; i++) {
      try {
        (studio.world as any).run(16);
      } catch {
        /* ignore */
      }
    }
    expect(countGround(studio.world)).toBeGreaterThanOrEqual(1);

    // Manually clear world (simulate external wipe)
    studio.world.clear();
    expect(countGround(studio.world)).toBe(0);

    // Step a few frames so PhysicsSystem execute runs and re-adds ground
    for (let i = 0; i < 8 && countGround(studio.world) === 0; i++) {
      try {
        studio["physics"].step();
      } catch {
        /* ignore */
      }
      // Force systems run path similar to main loop minimal invocation
      try {
        (studio.world as any).run(16);
      } catch {
        /* ignore */
      }
    }
    expect(countGround(studio.world)).toBeGreaterThanOrEqual(1);
  });
});
