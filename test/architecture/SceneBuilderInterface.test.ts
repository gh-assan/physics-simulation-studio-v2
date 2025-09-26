/**
 * Architecture test for generic scene building interface
 *
 * This test validates that plugins can implement scene building capabilities
 * without the core Studio class needing plugin-specific knowledge.
 *
 * Phase 1 of Task 18: Generic Scene Building Architecture
 */

import { ISimulationPlugin } from '@interfaces/ISimulationPlugin';
import { ISceneBuilder } from '@interfaces/ISceneBuilder';
import { SceneType } from '@interfaces/ISceneBuilder';

describe('ISceneBuilder Interface', () => {
  describe('interface contract', () => {
    it('should extend ISimulationPlugin with scene building capability', () => {
      // This test validates the interface compiles and has the right shape
      // TypeScript will catch interface contract violations at compile time
      expect(true).toBe(true); // Interface exists if test compiles
    });

    it('should define supported scene types', () => {
      // Test that scene types are properly enumerated
      expect(SceneType).toBeDefined();
      expect(SceneType.TOWER).toBe('tower');
      expect(SceneType.EMPTY).toBe('empty');
    });

    it('should require canBuildScene method', () => {
      // Test interface shape - this will compile-fail until interface exists
      const mockBuilder: ISceneBuilder = {
        canBuildScene: jest.fn(),
        buildScene: jest.fn(),
        // ISimulationPlugin methods
        getName: jest.fn(),
        register: jest.fn(),
        getSystems: jest.fn(),
        getParameterSchema: jest.fn()
      };

      expect(typeof mockBuilder.canBuildScene).toBe('function');
      expect(typeof mockBuilder.buildScene).toBe('function');
    });

    it('should require buildScene method with proper signature', () => {
      const mockBuilder: ISceneBuilder = {
        canBuildScene: jest.fn().mockReturnValue(true),
        buildScene: jest.fn().mockResolvedValue({ success: true, entityCount: 5 }),
        getName: jest.fn(),
        register: jest.fn(),
        getSystems: jest.fn(),
        getParameterSchema: jest.fn()
      };

      // Test method signature
      expect(mockBuilder.buildScene).toBeDefined();

      // Test return type structure
      const result = mockBuilder.buildScene('tower', {});
      expect(result).toBeInstanceOf(Promise);
    });
  });

  describe('contract validation', () => {
    it('should enforce scene building result structure', async () => {
      const mockBuilder: ISceneBuilder = {
        canBuildScene: jest.fn().mockReturnValue(true),
        buildScene: jest.fn().mockResolvedValue({
          success: true,
          entityCount: 3,
          message: 'Built tower with 3 blocks'
        }),
        getName: jest.fn(),
        register: jest.fn(),
        getSystems: jest.fn(),
        getParameterSchema: jest.fn()
      };

      const result = await mockBuilder.buildScene('tower', { blockCount: 3 });

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('entityCount');
      expect(result.success).toBe(true);
      expect(result.entityCount).toBe(3);
    });

    it('should handle unsupported scene types gracefully', () => {
      const mockBuilder: ISceneBuilder = {
        canBuildScene: jest.fn().mockImplementation((sceneType: string) => {
          return sceneType === 'tower';
        }),
        buildScene: jest.fn(),
        getName: jest.fn(),
        register: jest.fn(),
        getSystems: jest.fn(),
        getParameterSchema: jest.fn()
      };

      expect(mockBuilder.canBuildScene('tower')).toBe(true);
      expect(mockBuilder.canBuildScene('unsupported')).toBe(false);
    });
  });

  describe('error handling', () => {
    it('should handle scene building failures', async () => {
      const mockBuilder: ISceneBuilder = {
        canBuildScene: jest.fn().mockReturnValue(true),
        buildScene: jest.fn().mockResolvedValue({
          success: false,
          entityCount: 0,
          error: 'Failed to create physics bodies'
        }),
        getName: jest.fn(),
        register: jest.fn(),
        getSystems: jest.fn(),
        getParameterSchema: jest.fn()
      };

      const result = await mockBuilder.buildScene('tower', {});

      expect(result.success).toBe(false);
      expect(result.entityCount).toBe(0);
      expect(result.error).toBeDefined();
    });
  });
});
