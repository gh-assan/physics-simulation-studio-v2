import { PluginRegistry } from '@core/PluginRegistry';
import { World } from '@dimforge/rapier3d-compat';
import { IPluginManifest } from '@interfaces/IPluginManifest';
import { IPluginManifestLoader } from '@interfaces/IPluginManifestLoader';
import { ISimulationPlugin } from '@interfaces/ISimulationPlugin';

class DummyWorld extends (World as any) { }

class TestPlugin implements ISimulationPlugin {
  getName() { return 'Test Plugin'; }
  register(): void {/* noop */ }
  getSystems() { return []; }
  getParameterSchema() { return null; }
}

class AltExportPlugin implements ISimulationPlugin {
  getName() { return 'Alt Export'; }
  register(): void {/* noop */ }
  getSystems() { return []; }
  getParameterSchema() { return null; }
}

describe('PluginRegistry Manifest Validation', () => {
  const studioMock: any = { world: {}, eventBus: { publish: jest.fn() } };
  const physicsWorld: any = {};

  it('throws on manifest missing main', async () => {
    const loader: IPluginManifestLoader = {
      loadManifests: async () => ([{ id: 'bad1' } as unknown as IPluginManifest]),
      resolveEntry: async () => ''
    };
    const registry = new PluginRegistry(studioMock, physicsWorld, loader);
    await expect(registry.autoRegisterPlugins()).rejects.toThrow(/missing required 'main'/i);
  });

  it('throws on invalid exportName', async () => {
    const loader: IPluginManifestLoader = {
      loadManifests: async () => ([{ id: 'bad2', main: './fake.js', exportName: 'DoesNotExist' }]),
      resolveEntry: async () => require.resolve('./__fixtures__/dummy-export.js')
    };
    const registry = new PluginRegistry(studioMock, physicsWorld, loader);
    await expect(registry.autoRegisterPlugins()).rejects.toThrow(/Export 'DoesNotExist' not found/i);
  });

  it('loads plugin with explicit exportName', async () => {
    const loader: IPluginManifestLoader = {
      loadManifests: async () => ([{ id: 'ok', main: './alt.js', exportName: 'AltExportPlugin' }]),
      resolveEntry: async () => require.resolve('./__fixtures__/alt-export.js')
    };
    const registry = new PluginRegistry(studioMock, physicsWorld, loader);
    await registry.autoRegisterPlugins();
    expect(registry.getPlugins().length).toBe(1);
    expect(registry.getPlugins()[0].getName()).toBe('Alt Export');
  });
});
