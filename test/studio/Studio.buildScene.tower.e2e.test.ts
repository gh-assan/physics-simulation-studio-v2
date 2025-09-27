// Task 18: E2E test for Studio.buildScene('tower') ensuring tower entities are created.
import { Studio } from "@studio/Studio";

// Helper to initialize studio and start (plugin registry etc.)
async function createStartedStudio(): Promise<Studio> {
  const studio = new Studio();
  await studio.start();
  return studio;
}

describe("Studio.buildScene tower", () => {
  it('buildScene("tower") creates expected number of entities', async () => {
    const studio = await createStartedStudio();
    const result: any = await (studio as any).buildScene("tower", {
      rows: 2,
      blocksPerRow: 3,
      spacing: 1.1,
      jitter: 0,
    });
    expect(result).toBeDefined();
    expect(result.success).toBe(true);
    expect(result.entityCount).toBeGreaterThanOrEqual(6);
    const worldEntities =
      (studio.world as any).entities?.size ||
      (studio.world as any).entities?.length ||
      0;
    expect(worldEntities).toBeGreaterThanOrEqual(6); // at least all blocks (ground plane may add +1)
  });
});
