import { Studio } from "@studio/Studio";

/**
 * Demo Scene spec: After starting, a tower builder API should exist (exposed through UI or direct method) that
 * builds rows * blocksPerRow entities and emits 'demo-scene-built' with count.
 */
describe("Demo Scene Tower Builder (buildScene API)", () => {
  it('buildScene("tower") succeeds and returns minimal entity count', async () => {
    const studio = new Studio();
    await studio.start();
    const result: any = await (studio as any).buildScene("tower", {
      rows: 2,
      blocksPerRow: 3,
      spacing: 1,
      jitter: 0,
    });
    expect(result.success).toBe(true);
    expect(result.entityCount).toBeGreaterThanOrEqual(6);
  });
});
