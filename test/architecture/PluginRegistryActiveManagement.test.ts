/**
 * Architecture test for PluginRegistry active plugin management
 *
 * This test validates that PluginRegistry can track which plugin is currently
 * active and provide access to scene building capabilities.
 *
 * Phase 1 of Task 18: Active Plugin Management
 */

import { PluginRegistry } from '@core/PluginRegistry';
import { System } from '@core/System';
import { World } from '@dimforge/rapier3d-compat';
import { ISceneBuilder } from '@interfaces/ISceneBuilder';
import { ISimulationPlugin } from '@interfaces/ISimulationPlugin';
import { IStudio } from '@interfaces/IStudio';

// Mock implementations
class MockStudio implements IStudio {
  eventBus = {} as any;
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

class MockPlugin implements ISimulationPlugin {
  constructor(private name: string) { }
  getName() { return this.name; }
  register() { }
  getSystems(): System[] { return []; }
  getParameterSchema() { return null; }
}

class MockSceneBuilderPlugin extends MockPlugin implements ISceneBuilder {
  canBuildScene(sceneType: string): boolean {
    return sceneType === 'tower';
  }

  async buildScene(sceneType: string, parameters: any) {
    return {
      success: true,
      entityCount: 5,
      message: `Built ${sceneType} scene`
    };
  }
}

describe('PluginRegistry Active Plugin Management', () => {
  let registry: PluginRegistry;
  let mockStudio: MockStudio;
  let mockWorld: World;

  beforeEach(() => {
    mockStudio = new MockStudio();
    mockWorld = {} as World;
    registry = new PluginRegistry(mockStudio as any, mockWorld);
  });

  describe('active plugin tracking', () => {
    it('should track the active plugin', () => {
      const plugin1 = new MockPlugin('Plugin1');
      const plugin2 = new MockPlugin('Plugin2');

      registry.registerPlugin(plugin1);
      registry.registerPlugin(plugin2);

      // Test that we can set and get active plugin
      registry.setActivePlugin('Plugin1');
      expect(registry.getActivePlugin()).toBe(plugin1);

      registry.setActivePlugin('Plugin2');
      expect(registry.getActivePlugin()).toBe(plugin2);
    });

    it('should return null when no active plugin is set', () => {
      expect(registry.getActivePlugin()).toBeNull();
    });

    it('should throw error when setting non-existent plugin as active', () => {
      expect(() => {
        registry.setActivePlugin('NonExistent');
      }).toThrow('Plugin "NonExistent" not found in registry');
    });

    it('should return list of available plugin names', () => {
      const plugin1 = new MockPlugin('Plugin1');
      const plugin2 = new MockPlugin('Plugin2');

      registry.registerPlugin(plugin1);
      registry.registerPlugin(plugin2);

      const names = registry.getPluginNames();
      expect(names).toEqual(['Plugin1', 'Plugin2']);
    });
  });

  describe('scene builder capabilities', () => {
    it('should identify if active plugin supports scene building', () => {
      const regularPlugin = new MockPlugin('Regular');
      const builderPlugin = new MockSceneBuilderPlugin('Builder');

      registry.registerPlugin(regularPlugin);
      registry.registerPlugin(builderPlugin);

      registry.setActivePlugin('Regular');
      expect(registry.canActivePluginBuildScenes()).toBe(false);

      registry.setActivePlugin('Builder');
      expect(registry.canActivePluginBuildScenes()).toBe(true);
    });

    it('should return active scene builder when available', () => {
      const builderPlugin = new MockSceneBuilderPlugin('Builder');
      registry.registerPlugin(builderPlugin);
      registry.setActivePlugin('Builder');

      const sceneBuilder = registry.getActiveSceneBuilder();
      expect(sceneBuilder).toBe(builderPlugin);
      expect(sceneBuilder?.canBuildScene('tower')).toBe(true);
    });

    it('should return null scene builder when active plugin does not support scene building', () => {
      const regularPlugin = new MockPlugin('Regular');
      registry.registerPlugin(regularPlugin);
      registry.setActivePlugin('Regular');

      const sceneBuilder = registry.getActiveSceneBuilder();
      expect(sceneBuilder).toBeNull();
    });

    it('should return null scene builder when no active plugin is set', () => {
      const sceneBuilder = registry.getActiveSceneBuilder();
      expect(sceneBuilder).toBeNull();
    });
  });

  describe('plugin switching', () => {
    it('should handle switching between plugins with different capabilities', () => {
      const regularPlugin = new MockPlugin('Regular');
      const builderPlugin = new MockSceneBuilderPlugin('Builder');

      registry.registerPlugin(regularPlugin);
      registry.registerPlugin(builderPlugin);

      // Start with regular plugin
      registry.setActivePlugin('Regular');
      expect(registry.canActivePluginBuildScenes()).toBe(false);

      // Switch to builder plugin
      registry.setActivePlugin('Builder');
      expect(registry.canActivePluginBuildScenes()).toBe(true);

      // Switch back
      registry.setActivePlugin('Regular');
      expect(registry.canActivePluginBuildScenes()).toBe(false);
    });
  });
});
