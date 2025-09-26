import { Studio } from '@studio/Studio';
import { PhysicsBody } from '../../components/PhysicsBody';
import { Position } from '../../components/Position';
import * as THREE from 'three';

/**
 * Task 18: Tower Rebuild Clears Previous Test
 *
 * Test that building tower A then tower B results in only entities
 * for B existing (no position remnants from A).
 *
 * Expected behavior:
 * - Building a new tower should clear previous tower entities by default
 * - No entities from the first tower should remain
 * - Only entities from the second tower should exist
 */
describe('TowerRebuildClearsPrevious', () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
  });

  afterEach(() => {
    studio.pause();
  });

  it('should clear previous tower entities when building a new tower', () => {
    // Build tower A (2x2 = 4 blocks)
    studio.buildTower({ rows: 2, blocksPerRow: 2, spacing: 1.2 });

    // Capture entity IDs from tower A
    const entitiesA = studio.world.getEntities();
    const rigidBodyEntitiesA = entitiesA.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });
    const idsA = new Set(rigidBodyEntitiesA.map(e => e.id));

    expect(rigidBodyEntitiesA.length).toBe(4);

    // Build tower B (3x1 = 3 blocks)
    studio.buildTower({ rows: 3, blocksPerRow: 1, spacing: 1.2 });

    // Check entities after building tower B
    const entitiesB = studio.world.getEntities();
    const rigidBodyEntitiesB = entitiesB.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });
    const idsB = new Set(rigidBodyEntitiesB.map(e => e.id));

    // Test 1: Should have exactly 3 rigid body entities (tower B only)
    expect(rigidBodyEntitiesB.length).toBe(3);

    // Test 2: None of tower A's entity IDs should remain
    for (const idA of idsA) {
      expect(idsB.has(idA)).toBe(false);
    }

    // Test 3: All current entities should be new (from tower B)
    for (const idB of idsB) {
      expect(idsA.has(idB)).toBe(false);
    }
  });

  it('should clear previous tower meshes when building a new tower', () => {
    // Build tower A
    studio.buildTower({ rows: 1, blocksPerRow: 2, spacing: 1.2 });

    // Force renderer update
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
    }

    // Capture mesh IDs from tower A
    const graphics = (studio as any).graphics;
    const meshes = (graphics as any).meshes as Map<string, THREE.Mesh>;
    const meshIdsA = new Set(Array.from(meshes.keys()));

    expect(meshIdsA.size).toBeGreaterThan(0);

    // Build tower B
    studio.buildTower({ rows: 2, blocksPerRow: 1, spacing: 1.2 });

    // Force renderer update
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
    }

    // Check meshes after building tower B
    const meshIdsB = new Set(Array.from(meshes.keys()));

    // Test: None of tower A's mesh IDs should remain
    for (const meshIdA of meshIdsA) {
      if (meshIdA.startsWith('entity-')) { // Only check physics object meshes
        expect(meshIdsB.has(meshIdA)).toBe(false);
      }
    }
  });

  it('should clear previous tower with different positions', () => {
    // Build tower A at default position
    studio.buildTower({ rows: 1, blocksPerRow: 2, spacing: 1.0 });

    const entitiesA = studio.world.getEntities();
    const rigidBodyEntitiesA = entitiesA.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    // Capture positions from tower A
    const positionsA = rigidBodyEntitiesA.map(entity => {
      const position = entity.getComponent(Position);
      return position ? { x: position.x, y: position.y, z: position.z } : null;
    }).filter(p => p !== null);

    expect(positionsA.length).toBe(2);

    // Build tower B with different spacing
    studio.buildTower({ rows: 1, blocksPerRow: 3, spacing: 2.0 });

    const entitiesB = studio.world.getEntities();
    const rigidBodyEntitiesB = entitiesB.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    // Capture positions from tower B
    const positionsB = rigidBodyEntitiesB.map(entity => {
      const position = entity.getComponent(Position);
      return position ? { x: position.x, y: position.y, z: position.z } : null;
    }).filter(p => p !== null);

    // Test 1: Should have 3 entities in tower B
    expect(positionsB.length).toBe(3);

    // Test 2: No positions from tower A should match positions in tower B
    for (const posA of positionsA) {
      for (const posB of positionsB) {
        const matches = Math.abs((posA as any).x - (posB as any).x) < 0.1 &&
                       Math.abs((posA as any).y - (posB as any).y) < 0.1 &&
                       Math.abs((posA as any).z - (posB as any).z) < 0.1;
        expect(matches).toBe(false);
      }
    }
  });
});

