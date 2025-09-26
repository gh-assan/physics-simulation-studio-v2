/**
 * Test for RigidBodyRenderer reconciliation logic
 *
 * This test validates that the renderer properly handles mesh existence
 * checks and prevents duplicate mesh creation in Task 18.
 */

import { RigidBodyRenderer } from '@plugins/rigid-body/RigidBodyRenderer';
import { GraphicsManager } from '@core/GraphicsManager';
import { World as ECSWorld } from '@core/World';
import { Entity } from '@core/Entity';
import { Position } from '@plugins/rigid-body/components/Position';
import { Rotation } from '@plugins/rigid-body/components/Rotation';

describe('RigidBodyRenderer Reconciliation', () => {
  let renderer: RigidBodyRenderer;
  let graphicsManager: GraphicsManager;
  let ecsWorld: ECSWorld;

  beforeEach(() => {
    // Mock DOM elements for GraphicsManager constructor
    const mockAppContainer = document.createElement('div');
    mockAppContainer.id = 'app';
    document.body.appendChild(mockAppContainer);

    graphicsManager = new GraphicsManager();
    ecsWorld = new ECSWorld();
    renderer = new RigidBodyRenderer(graphicsManager, ecsWorld);

    // Clean up
    return () => {
      document.body.removeChild(mockAppContainer);
    };
  });

  afterEach(() => {
    renderer.dispose();
  });

  describe('mesh existence checking', () => {
    it('should not create duplicate meshes when mesh already exists', () => {
      // Create an entity with position and rotation
      const entity = new Entity();
      entity.addComponent(new Position(0, 1, 0));
      entity.addComponent(new Rotation(0, 0, 0, 1));
      ecsWorld.addEntity(entity);

      // Pre-create the mesh directly in GraphicsManager
      graphicsManager.addMesh(entity.id, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, 'cube');
      expect(graphicsManager.hasMesh(entity.id)).toBe(true);

      // Spy on addMesh to ensure it's not called again
      const addMeshSpy = jest.spyOn(graphicsManager, 'addMesh');

      // Update the renderer - should not call addMesh since mesh exists
      renderer.update({} as any, {} as any, 0.016);

      // Verify addMesh was not called
      expect(addMeshSpy).not.toHaveBeenCalled();

      // Verify the entity is tracked as created
      expect(renderer['created'].has(entity.id)).toBe(true);

      addMeshSpy.mockRestore();
    });

    it('should create mesh when it does not exist', () => {
      // Create an entity with position and rotation
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Rotation(0, 0, 0, 1));
      ecsWorld.addEntity(entity);

      // Ensure mesh does not exist
      expect(graphicsManager.hasMesh(entity.id)).toBe(false);

      // Spy on addMesh to verify it gets called
      const addMeshSpy = jest.spyOn(graphicsManager, 'addMesh');

      // Update the renderer - should create the mesh
      renderer.update({} as any, {} as any, 0.016);

      // Verify addMesh was called with correct parameters
      expect(addMeshSpy).toHaveBeenCalledWith(
        entity.id,
        { x: 1, y: 2, z: 3 },
        { x: 0, y: 0, z: 0, w: 1 },
        'cube'
      );

      // Verify the mesh exists now
      expect(graphicsManager.hasMesh(entity.id)).toBe(true);

      // Verify the entity is tracked as created
      expect(renderer['created'].has(entity.id)).toBe(true);

      addMeshSpy.mockRestore();
    });

    it('should handle multiple entities with mixed pre-existing and new meshes', () => {
      // Create multiple entities
      const entity1 = new Entity();
      entity1.addComponent(new Position(0, 0, 0));
      entity1.addComponent(new Rotation(0, 0, 0, 1));
      ecsWorld.addEntity(entity1);

      const entity2 = new Entity();
      entity2.addComponent(new Position(1, 1, 1));
      entity2.addComponent(new Rotation(0, 0, 0, 1));
      ecsWorld.addEntity(entity2);

      const entity3 = new Entity();
      entity3.addComponent(new Position(2, 2, 2));
      entity3.addComponent(new Rotation(0, 0, 0, 1));
      ecsWorld.addEntity(entity3);

      // Pre-create mesh for entity1 only
      graphicsManager.addMesh(entity1.id, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, 'cube');

      // Spy on addMesh
      const addMeshSpy = jest.spyOn(graphicsManager, 'addMesh');

      // Update the renderer
      renderer.update({} as any, {} as any, 0.016);

      // Verify addMesh was called only for entity2 and entity3
      expect(addMeshSpy).toHaveBeenCalledTimes(2);
      expect(addMeshSpy).toHaveBeenCalledWith(entity2.id, { x: 1, y: 1, z: 1 }, { x: 0, y: 0, z: 0, w: 1 }, 'cube');
      expect(addMeshSpy).toHaveBeenCalledWith(entity3.id, { x: 2, y: 2, z: 2 }, { x: 0, y: 0, z: 0, w: 1 }, 'cube');

      // Verify all entities are tracked as created
      expect(renderer['created'].has(entity1.id)).toBe(true);
      expect(renderer['created'].has(entity2.id)).toBe(true);
      expect(renderer['created'].has(entity3.id)).toBe(true);

      addMeshSpy.mockRestore();
    });
  });

  describe('stale entity cleanup', () => {
    it('should remove tracking for entities that no longer exist', () => {
      // Create and track an entity
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Rotation(0, 0, 0, 1));
      ecsWorld.addEntity(entity);

      // Update to create mesh and track entity
      renderer.update({} as any, {} as any, 0.016);
      expect(renderer['created'].has(entity.id)).toBe(true);

      // Remove entity from world
      ecsWorld.removeEntity(entity.id);

      // Update again - should clean up stale tracking
      renderer.update({} as any, {} as any, 0.016);

      // Verify tracking was removed
      expect(renderer['created'].has(entity.id)).toBe(false);
    });
  });
});
