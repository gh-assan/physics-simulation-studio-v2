import { Studio } from '@studio/Studio';
import { PhysicsBody } from '../../components/PhysicsBody';

/**
 * Task 18: Auto Reset Default Behavior Test
 *
 * Test that calling buildTower twice without reset arg behaves
 * as if reset=true by default.
 *
 * Expected behavior:
 * - First buildTower() creates entities
 * - Second buildTower() without reset arg should clear first tower and create new one
 * - Entity count should match only the second tower
 */
describe('AutoResetDefaultBehavior', () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
  });

  afterEach(() => {
    studio.pause();
  });

  it('should reset by default when no reset parameter is provided', () => {
    // First tower: 1x2 = 2 blocks
    studio.buildTower({ rows: 1, blocksPerRow: 2, spacing: 1.2 });

    let entities = studio.world.getEntities();
    let rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    expect(rigidBodyEntities.length).toBe(2);

    // Second tower: 2x1 = 2 blocks (same count but different arrangement)
    // No reset parameter provided - should default to reset=true
    studio.buildTower({ rows: 2, blocksPerRow: 1, spacing: 1.2 });

    entities = studio.world.getEntities();
    rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    // Should still have only 2 entities (from second tower, first tower cleared)
    expect(rigidBodyEntities.length).toBe(2);
  });

  it('should reset by default with different tower sizes', () => {
    // First tower: 2x2 = 4 blocks
    studio.buildTower({ rows: 2, blocksPerRow: 2, spacing: 1.2 });

    let entities = studio.world.getEntities();
    let rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    expect(rigidBodyEntities.length).toBe(4);

    // Second tower: 1x3 = 3 blocks
    // No reset parameter provided - should default to reset=true
    studio.buildTower({ rows: 1, blocksPerRow: 3, spacing: 1.2 });

    entities = studio.world.getEntities();
    rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    // Should have only 3 entities (from second tower)
    expect(rigidBodyEntities.length).toBe(3);
  });

  it('should reset by default even with jitter parameter', () => {
    // First tower with jitter
    studio.buildTower({ rows: 1, blocksPerRow: 2, spacing: 1.2, jitter: 0.1 });

    let entities = studio.world.getEntities();
    let rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    expect(rigidBodyEntities.length).toBe(2);

    // Second tower with different jitter - no reset parameter
    studio.buildTower({ rows: 1, blocksPerRow: 4, spacing: 1.0, jitter: 0.05 });

    entities = studio.world.getEntities();
    rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    // Should have only 4 entities (from second tower)
    expect(rigidBodyEntities.length).toBe(4);
  });
});

