/**
 * Test for RigidBodySceneBuilder
 *
 * This test validates that the rigid-body plugin can implement scene building
 * capabilities via the ISceneBuilder interface for Task 18 architectural refactor.
 */

import { GraphicsManager } from '@core/GraphicsManager';
import { World as ECSWorld } from '@core/World';
import { SceneType } from '@interfaces/ISceneBuilder';
import { IStudio } from '@interfaces/IStudio';
import { RigidBodySceneBuilder } from '@plugins/rigid-body/RigidBodySceneBuilder';

// Mock studio implementation
class MockStudio implements IStudio {
  eventBus = {
    publish: jest.fn(),
    subscribe: jest.fn(),
    unsubscribe: jest.fn()
  } as any;
  graphics = {} as any;
  ui = {} as any;
  logger = {
    setLevel: jest.fn(),
    getLevel: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };
  physics = {} as any;
  world = {} as any;
}

describe('RigidBodySceneBuilder', () => {
  let sceneBuilder: RigidBodySceneBuilder;
  let graphicsManager: GraphicsManager;
  let ecsWorld: ECSWorld;
  let mockStudio: MockStudio;

  beforeEach(() => {
    // Mock DOM elements for GraphicsManager constructor
    const mockAppContainer = document.createElement('div');
    mockAppContainer.id = 'app';
    document.body.appendChild(mockAppContainer);

    graphicsManager = new GraphicsManager();
    ecsWorld = new ECSWorld();
    mockStudio = new MockStudio();

    sceneBuilder = new RigidBodySceneBuilder(graphicsManager, ecsWorld, mockStudio as any);

    // Clean up
    return () => {
      document.body.removeChild(mockAppContainer);
    };
  });

  describe('ISceneBuilder interface compliance', () => {
    it('should implement canBuildScene method', () => {
      expect(typeof sceneBuilder.canBuildScene).toBe('function');
    });

    it('should implement buildScene method', () => {
      expect(typeof sceneBuilder.buildScene).toBe('function');
    });

    it('should support tower scene type', () => {
      expect(sceneBuilder.canBuildScene(SceneType.TOWER)).toBe(true);
      expect(sceneBuilder.canBuildScene('tower')).toBe(true);
    });

    it('should support empty scene type', () => {
      expect(sceneBuilder.canBuildScene(SceneType.EMPTY)).toBe(true);
      expect(sceneBuilder.canBuildScene('empty')).toBe(true);
    });

    it('should not support unsupported scene types', () => {
      expect(sceneBuilder.canBuildScene('unsupported')).toBe(false);
      expect(sceneBuilder.canBuildScene('pyramid')).toBe(false);
    });
  });

  describe('scene building functionality', () => {
    it('should build tower scene with default parameters', async () => {
      const result = await sceneBuilder.buildScene('tower', {});
      console.log('Result:', JSON.stringify(result, null, 2));

      expect(result.success).toBe(true);
      expect(result.entityCount).toBeGreaterThan(0);
      expect(result.message).toContain('tower');

      // Verify entities were created in the world (may include ground plane or other infrastructure)
      const entities = ecsWorld.getEntities();
      console.log('Expected:', result.entityCount, 'Actual:', entities.length);
      expect(entities.length).toBeGreaterThanOrEqual(result.entityCount);
    });

    it('should build tower scene with custom block count', async () => {
      const result = await sceneBuilder.buildScene('tower', { blockCount: 7 });

      expect(result.success).toBe(true);
      expect(result.entityCount).toBe(7);
      expect(result.message).toContain('7');

      // Verify correct number of entities (may include infrastructure)
      const entities = ecsWorld.getEntities();
      expect(entities.length).toBeGreaterThanOrEqual(7);
    });

    it('should build empty scene', async () => {
      // First add some entities
      await sceneBuilder.buildScene('tower', { blockCount: 3 });
      expect(ecsWorld.getEntities().length).toBeGreaterThanOrEqual(3);

      // Then clear with empty scene
      const result = await sceneBuilder.buildScene('empty', {});

      expect(result.success).toBe(true);
      expect(result.entityCount).toBe(0);
      expect(result.message).toContain('cleared');

      // Verify all entities were removed
      const entities = ecsWorld.getEntities();
      expect(entities.length).toBe(0);
    });

    it('should handle scene building with reset enabled', async () => {
      // Build initial tower
      await sceneBuilder.buildScene('tower', { blockCount: 3 });
      const initialCount = ecsWorld.getEntities().length;
      expect(initialCount).toBeGreaterThanOrEqual(3);

      // Build new tower with reset
      const result = await sceneBuilder.buildScene('tower', { blockCount: 5, reset: true });

      expect(result.success).toBe(true);
      expect(result.entityCount).toBe(5);

      // Verify old entities were cleared and new ones created
      const entities = ecsWorld.getEntities();
      expect(entities.length).toBeGreaterThanOrEqual(5);
      // Should be different from initial count since we reset
      expect(entities.length).not.toBe(initialCount);
    });

    it('should handle scene building with reset disabled', async () => {
      // Build initial tower
      await sceneBuilder.buildScene('tower', { blockCount: 3 });
      const initialCount = ecsWorld.getEntities().length;
      expect(initialCount).toBeGreaterThanOrEqual(3);

      // Build additional tower without reset
      const result = await sceneBuilder.buildScene('tower', { blockCount: 2, reset: false });

      expect(result.success).toBe(true);
      expect(result.entityCount).toBe(2);

      // Verify entities were added
      const entities = ecsWorld.getEntities();
      expect(entities.length).toBeGreaterThan(initialCount);
    });
  });

  describe('error handling', () => {
    it('should handle invalid scene type gracefully', async () => {
      const result = await sceneBuilder.buildScene('invalid', {});

      expect(result.success).toBe(false);
      expect(result.entityCount).toBe(0);
      expect(result.error).toContain('Unsupported scene type');
    });

    it('should handle invalid parameters gracefully', async () => {
      const result = await sceneBuilder.buildScene('tower', { blockCount: -5 });

      expect(result.success).toBe(false);
      expect(result.entityCount).toBe(0);
      expect(result.error).toContain('Invalid blockCount');
    });
  });

  describe('ISimulationPlugin interface compliance', () => {
    it('should implement getName method', () => {
      expect(typeof sceneBuilder.getName).toBe('function');
      expect(sceneBuilder.getName()).toBe('rigid-body');
    });

    it('should implement register method', () => {
      expect(typeof sceneBuilder.register).toBe('function');
    });

    it('should implement getSystems method', () => {
      expect(typeof sceneBuilder.getSystems).toBe('function');
      const systems = sceneBuilder.getSystems();
      expect(Array.isArray(systems)).toBe(true);
    });

    it('should implement getParameterSchema method', () => {
      expect(typeof sceneBuilder.getParameterSchema).toBe('function');
    });
  });
});
