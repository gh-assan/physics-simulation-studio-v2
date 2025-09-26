// Task 18 Step 7: RED E2E test for Studio.buildScene('tower')
// Captures baseline entity count produced by existing buildTower implementation.
import { Studio } from '@studio/Studio';

// Helper to initialize studio and start (plugin registry etc.)
async function createStartedStudio(): Promise<Studio> {
  const studio = new Studio();
  await studio.start();
  return studio;
}

describe('Studio.buildScene tower (Task 18 RED)', () => {
  it('buildScene("tower") reproduces legacy buildTower entity count', async () => {
    const studio = await createStartedStudio();

    // Arrange: use legacy API to determine expected baseline
    studio.buildTower({ rows: 2, blocksPerRow: 3, spacing: 1.1, jitter: 0 });
    const worldEntitiesAfterLegacy = (studio.world as any).entities?.size || (studio.world as any).entities?.length || 0;

    // Reset scene to isolate second build
    studio.resetScene();

    // Act: new API (not yet implemented) should exist and reproduce entity count
    const result: any = await (studio as any).buildScene?.('tower', { rows: 2, blocksPerRow: 3, spacing: 1.1, jitter: 0 });

    expect((studio as any).buildScene).toBeDefined(); // Will fail until implemented
    expect(result).toBeDefined();
    expect(result.success).toBe(true);
    const worldEntitiesAfterNew = (studio.world as any).entities?.size || (studio.world as any).entities?.length || 0;
    expect(worldEntitiesAfterNew).toBe(worldEntitiesAfterLegacy);
  });
});
