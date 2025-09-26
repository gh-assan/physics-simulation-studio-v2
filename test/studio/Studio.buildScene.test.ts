/**
 * Test for Studio.buildScene method
 *
 * This test validates that Studio can delegate scene building to the active plugin
 * without needing plugin-specific knowledge, replacing the hardcoded buildTower method.
 *
 * Part of Task 18 architectural refactor.
 */

import { Studio } from '@studio/Studio';
import { PluginRegistry } from '@core/PluginRegistry';
import { GraphicsManager } from '@core/GraphicsManager';
import { World as ECSWorld } from '@core/World';
import { ISceneBuilder, SceneType } from '@interfaces/ISceneBuilder';
import { ISimulationPlugin } from '@interfaces/ISimulationPlugin';

// Mock scene builder plugin
class MockSceneBuilderPlugin implements ISceneBuilder {
  private buildCount = 0;

  getName(): string { return 'mock-scene-builder'; }
  register(): void {}
  getSystems() { return []; }
  getParameterSchema() { return null; }

  canBuildScene(sceneType: string): boolean {
    return sceneType === 'tower' || sceneType === 'empty';
  }

  async buildScene(sceneType: string, parameters: any) {
    this.buildCount++;

    if (sceneType === 'tower') {
      const blockCount = parameters.blockCount || 5;
      return {
        success: true,
        entityCount: blockCount,
        message: `Mock built tower with ${blockCount} blocks`
      };
    }

    if (sceneType === 'empty') {
      return {
        success: true,
        entityCount: 0,
        message: 'Mock cleared scene'
      };
    }

    return {
      success: false,
      entityCount: 0,
      error: 'Unsupported scene type'
    };
  }

  getBuildCount(): number {
    return this.buildCount;
  }
}

// Mock non-scene-builder plugin
class MockRegularPlugin implements ISimulationPlugin {
  getName(): string { return 'mock-regular'; }
  register(): void {}
  getSystems() { return []; }
  getParameterSchema() { return null; }
}

describe('Studio.buildScene', () => {
  let studio: Studio;
  let mockSceneBuilder: MockSceneBuilderPlugin;
  let mockRegularPlugin: MockRegularPlugin;

  beforeEach(async () => {
    // Mock DOM elements for GraphicsManager
    const mockAppContainer = document.createElement('div');
    mockAppContainer.id = 'app';
    document.body.appendChild(mockAppContainer);

    // Create studio and start it to initialize plugin registry
    studio = new Studio();
    await studio.start();

    mockSceneBuilder = new MockSceneBuilderPlugin();
    mockRegularPlugin = new MockRegularPlugin();

    // Register plugins manually (bypassing plugin loading system for test)
    studio.pluginRegistry.registerPlugin(mockSceneBuilder);
    studio.pluginRegistry.registerPlugin(mockRegularPlugin);

    // Clean up
    return () => {
      // No explicit stop method needed - studio cleanup is automatic
      document.body.removeChild(mockAppContainer);
    };
  });

  describe('generic scene building', () => {
    it('should implement buildScene method', () => {
      expect(typeof studio.buildScene).toBe('function');
    });

    it('should delegate to active plugin when it supports scene building', async () => {
      // Set scene builder as active plugin
      studio.pluginRegistry.setActivePlugin('mock-scene-builder');

      const result = await studio.buildScene('tower', { blockCount: 7 });

      expect(result.success).toBe(true);
      expect(result.entityCount).toBe(7);
      expect(result.message).toContain('Mock built tower with 7 blocks');
      expect(mockSceneBuilder.getBuildCount()).toBe(1);
    });

    it('should return error when active plugin does not support scene building', async () => {
      // Set regular plugin as active plugin
      studio.pluginRegistry.setActivePlugin('mock-regular');

      const result = await studio.buildScene('tower', {});

      expect(result.success).toBe(false);
      expect(result.error).toContain('does not support scene building');
    });

    it('should return error when no active plugin is set', async () => {
      // Explicitly clear the active plugin (Studio now auto-sets first plugin as active)
      studio.pluginRegistry.setActivePlugin(null);

      const result = await studio.buildScene('tower', {});

      expect(result.success).toBe(false);
      expect(result.error).toContain('No active plugin');
    });

    it('should handle different scene types', async () => {
      studio.pluginRegistry.setActivePlugin('mock-scene-builder');

      // Test tower scene
      const towerResult = await studio.buildScene('tower', { blockCount: 3 });
      expect(towerResult.success).toBe(true);
      expect(towerResult.entityCount).toBe(3);

      // Test empty scene
      const emptyResult = await studio.buildScene('empty', {});
      expect(emptyResult.success).toBe(true);
      expect(emptyResult.entityCount).toBe(0);
    });

    it('should handle unsupported scene types gracefully', async () => {
      studio.pluginRegistry.setActivePlugin('mock-scene-builder');

      const result = await studio.buildScene('unsupported', {});

      expect(result.success).toBe(false);
      expect(result.error).toContain('Unsupported scene type');
    });
  });

  describe('backwards compatibility', () => {
    it('should maintain buildTower method for backwards compatibility', () => {
      expect(typeof studio.buildTower).toBe('function');
    });

    it('should delegate buildTower to buildScene internally', async () => {
      studio.pluginRegistry.setActivePlugin('mock-scene-builder');

      // Spy on buildScene to verify delegation
      const buildSceneSpy = jest.spyOn(studio, 'buildScene');

      // Call buildTower
      studio.buildTower({ rows: 3, blocksPerRow: 2, spacing: 1.2 });

      // Verify buildScene was called
      expect(buildSceneSpy).toHaveBeenCalledWith('tower', expect.objectContaining({
        blockCount: 6, // 3 rows * 2 blocks per row
        reset: true
      }));

      buildSceneSpy.mockRestore();
    });
  });
});
