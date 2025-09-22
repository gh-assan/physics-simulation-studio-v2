import { PluginRegistry } from '@core/PluginRegistry';
import { IPluginManifest } from '@interfaces/IPluginManifest';
import { IPluginManifestLoader } from '@interfaces/IPluginManifestLoader';

/**
 * This spec enforces that plugin manifests MUST include an explicit exportName.
 * The previous heuristic (first export) is being removed for determinism.
 */

describe('PluginRegistry exportName requirement', () => {
  const studioMock: any = { world: {}, eventBus: { publish: jest.fn() } };
  const physicsWorld: any = {};

  it('rejects manifest missing exportName (even if module has single export)', async () => {
    const loader: IPluginManifestLoader = {
      loadManifests: async () => ([{ id: 'no-export-name', main: './dummy.js' } as unknown as IPluginManifest]),
      resolveEntry: async () => require.resolve('./__fixtures__/dummy-export.js')
    };
    const registry = new PluginRegistry(studioMock, physicsWorld, loader);
    await expect(registry.autoRegisterPlugins()).rejects.toThrow(/exportName.*required/i);
  });
});
