import { Studio } from '@studio/Studio';
import { PhysicsBody } from '../../components/PhysicsBody';
import { Position } from '../../components/Position';
import { Rotation } from '../../components/Rotation';
import { Entity } from '@core/Entity';
import * as THREE from 'three';

/**
 * Task 18: Duplicate Mesh Elimination Test
 *
 * Test that after building a tower and updating renderer once,
 * mesh count equals rigid body entity count with no green materials.
 *
 * Expected behavior:
 * - Each rigid body entity should have exactly one mesh
 * - No meshes should use green MeshBasicMaterial (0x00ff00)
 * - Mesh count should equal entity count
 */
describe('DuplicateMeshElimination', () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();

    // Set up entity creation service for buildTower to work
    const svc = {
      getName: () => 'TestCreationService',
      supports: () => true,
      createPhysicsObject: (params: any) => {
        const entity = new Entity();
        entity.addComponent(new Position(params.position.x, params.position.y, params.position.z));
        entity.addComponent(new Rotation(params.rotation.x, params.rotation.y, params.rotation.z, params.rotation.w));
        entity.addComponent(new PhysicsBody(params.mass, params.friction, params.restitution));
        params.world.addEntity(entity);
        return entity;
      }
    };
    (studio.ui as any).setEntityCreationService(svc);
  });

  afterEach(() => {
    studio.pause();
  });

  it('should have exactly one mesh per rigid body entity with no green materials', () => {
    // Build a 2x2 tower (4 blocks)
    studio.buildTower({ rows: 2, blocksPerRow: 2, spacing: 1.2 });

    // Force a render update so RigidBodyRenderer processes entities
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
    }

    // Get all rigid body entities (exclude ground plane)
    const entities = studio.world.getEntities();
    const rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    // Get all meshes from graphics manager
    const graphics = (studio as any).graphics;
    const meshes = (graphics as any).meshes as Map<string, THREE.Mesh>;
    const rigidBodyMeshes = Array.from(meshes.values()).filter(mesh => {
      // Filter out infrastructure meshes (grid, lights, etc.)
      return mesh.geometry instanceof THREE.BoxGeometry ||
             mesh.geometry instanceof THREE.SphereGeometry;
    });

    // Test 1: Mesh count should equal rigid body entity count (no duplicates)
    expect(rigidBodyMeshes.length).toBe(rigidBodyEntities.length);

    // Test 2: No meshes should use green MeshBasicMaterial (0x00ff00)
    for (const mesh of rigidBodyMeshes) {
      const material = mesh.material as THREE.Material;

      // Check if it's a MeshBasicMaterial with green color
      if (material instanceof THREE.MeshBasicMaterial) {
        expect(material.color.getHex()).not.toBe(0x00ff00);
      }
    }

    // Test 3: All rigid body entities should have corresponding meshes
    for (const entity of rigidBodyEntities) {
      const mesh = meshes.get(entity.id);
      expect(mesh).toBeDefined();
    }
  });

  it('should not create duplicate meshes when renderer updates multiple times', () => {
    // Build a simple tower
    studio.buildTower({ rows: 1, blocksPerRow: 2, spacing: 1.2 });

    // Update renderer multiple times
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
    }

    // Get rigid body entities and meshes
    const entities = studio.world.getEntities();
    const rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    const graphics = (studio as any).graphics;
    const meshes = (graphics as any).meshes as Map<string, THREE.Mesh>;
    const rigidBodyMeshes = Array.from(meshes.values()).filter(mesh => {
      return mesh.geometry instanceof THREE.BoxGeometry ||
             mesh.geometry instanceof THREE.SphereGeometry;
    });

    // Should still have 1:1 ratio even after multiple updates
    expect(rigidBodyMeshes.length).toBe(rigidBodyEntities.length);
  });
});

