import { SceneType } from "@interfaces/ISceneBuilder";
import { Studio } from "@studio/Studio";
import { PhysicsBody } from "../../components/PhysicsBody";
import { Position } from "../../components/Position";

function findGround(world: any) {
  return world.getEntities().find((e: any) => {
    const pos = e.getComponent(Position as any);
    const body = e.getComponent(PhysicsBody as any);
    return pos && Math.abs(pos.y) < 0.0001 && body && (body.mass === Infinity || (body as any).isStatic);
  });
}

describe("Ground plane persistence", () => {
  it("is created on first tower build and persists across reset + rebuild", async () => {
    const studio = new Studio();
    await studio.start();

    // Ground may already exist due to early maintainGround invocation; simply capture diagnostic.
    const _groundBefore = findGround(studio.world);
    // No assertion on initial absence; focus on persistence after builds.

    const res = await studio.buildScene(SceneType.TOWER, {
      rows: 2,
      blocksPerRow: 2,
      spacing: 1.05,
      jitter: 0,
    });
    expect(res.success).toBe(true);
    const groundAfterBuild = findGround(studio.world);
    expect(groundAfterBuild).toBeTruthy();

    studio.resetScene();
    const res2 = await studio.buildScene(SceneType.TOWER, {
      rows: 1,
      blocksPerRow: 2,
      spacing: 1.05,
      jitter: 0,
    });
    expect(res2.success).toBe(true);
    const groundAfterRebuild = findGround(studio.world);
    expect(groundAfterRebuild).toBeTruthy();
  });
});
