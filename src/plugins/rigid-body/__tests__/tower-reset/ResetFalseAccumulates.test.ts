import { Studio } from '@studio/Studio';
import { PhysicsBody } from '../../components/PhysicsBody';

/**
 * Task 18: Reset False Accumulates Test
 *
 * Test that calling buildTower with { reset:false } accumulates
 * entities instead of replacing them.
 *
 * Expected behavior:
 * - First buildTower() creates entities
 * - Second buildTower({ reset: false }) should keep first tower and add new one
 * - Entity count should be sum of both towers
 */
describe('ResetFalseAccumulates', () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
  });

  afterEach(() => {
    studio.pause();
  });

  it('should accumulate entities when reset is explicitly false', () => {
    // First tower: 1x2 = 2 blocks
    studio.buildTower({ rows: 1, blocksPerRow: 2, spacing: 1.2 });

    let entities = studio.world.getEntities();
    let rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    expect(rigidBodyEntities.length).toBe(2);
    const firstTowerIds = new Set(rigidBodyEntities.map(e => e.id));

    // Second tower with reset=false: 1x3 = 3 blocks
    // Note: This will fail initially since the reset parameter doesn't exist yet
    (studio as any).buildTower({ rows: 1, blocksPerRow: 3, spacing: 1.2 }, { reset: false });

    entities = studio.world.getEntities();
    rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    // Should have 5 entities total (2 from first + 3 from second)
    expect(rigidBodyEntities.length).toBe(5);

    // All entities from first tower should still exist
    for (const id of firstTowerIds) {
      const entity = rigidBodyEntities.find(e => e.id === id);
      expect(entity).toBeDefined();
    }
  });

  it('should accumulate multiple towers with reset false', () => {
    // First tower: 1x1 = 1 block
    studio.buildTower({ rows: 1, blocksPerRow: 1, spacing: 1.2 });

    let entities = studio.world.getEntities();
    let rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    expect(rigidBodyEntities.length).toBe(1);

    // Second tower with reset=false: 1x2 = 2 blocks
    (studio as any).buildTower({ rows: 1, blocksPerRow: 2, spacing: 1.2 }, { reset: false });

    entities = studio.world.getEntities();
    rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    expect(rigidBodyEntities.length).toBe(3);

    // Third tower with reset=false: 2x1 = 2 blocks
    (studio as any).buildTower({ rows: 2, blocksPerRow: 1, spacing: 1.2 }, { reset: false });

    entities = studio.world.getEntities();
    rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    // Should have 5 entities total (1 + 2 + 2)
    expect(rigidBodyEntities.length).toBe(5);
  });

  it('should mix reset true and false correctly', () => {
    // First tower: 2x2 = 4 blocks
    studio.buildTower({ rows: 2, blocksPerRow: 2, spacing: 1.2 });

    let entities = studio.world.getEntities();
    let rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    expect(rigidBodyEntities.length).toBe(4);

    // Second tower with reset=false: 1x1 = 1 block (accumulate)
    (studio as any).buildTower({ rows: 1, blocksPerRow: 1, spacing: 1.2 }, { reset: false });

    entities = studio.world.getEntities();
    rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    expect(rigidBodyEntities.length).toBe(5); // 4 + 1

    // Third tower with default reset (should clear all and create new)
    studio.buildTower({ rows: 1, blocksPerRow: 3, spacing: 1.2 });

    entities = studio.world.getEntities();
    rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    // Should have only 3 entities (from third tower, previous cleared)
    expect(rigidBodyEntities.length).toBe(3);
  });
});

