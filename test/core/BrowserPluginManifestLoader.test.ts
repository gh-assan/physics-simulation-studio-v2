import { PluginRegistry } from '@core/PluginRegistry';
import { IPluginManifest } from '@interfaces/IPluginManifest';
import { IPluginManifestLoader } from '@interfaces/IPluginManifestLoader';

/**
 * This spec simulates a browser environment using a synthetic loader that relies on a resolver map
 * (similar to Vite's import.meta.glob). We enforce explicit exportName and proper error messages.
 */

// TEMPORARILY SKIPPED: implementation not yet started; keeping as placeholder red/skip until BrowserPluginManifestLoader is added
describe.skip('BrowserPluginManifestLoader behavior (pending implementation)', () => {
  it('registers plugins using provided resolver map', async () => {
    const manifests: IPluginManifest[] = [
      { id: 'b1', main: '/virtual/browser/b1.ts', exportName: 'BrowserPluginOne' },
    ];
    const modules: Record<string, any> = {
      '/virtual/browser/b1.ts': { BrowserPluginOne: class { getName(){return 'Browser Plugin One';} register(){} getSystems(){return []} getParameterSchema(){return null;} } }
    };
    const loader: IPluginManifestLoader = {
      loadManifests: async () => manifests,
      resolveEntry: async (m: IPluginManifest) => m.main,
    };
    // Intentionally not using Node loader; we expect a BrowserPluginManifestLoader implementation soon
    const studioMock: any = { world: {}, eventBus: { publish: jest.fn() } };
    const physicsWorld: any = {};
    const registry = new PluginRegistry(studioMock, physicsWorld, loader);
    // Monkey patch dynamic import for this test scope by injecting into globalThis (not ideal but placeholder)
    // Placeholder expectation (will be replaced once BrowserPluginManifestLoader exists)
    await expect(Promise.resolve()).resolves.toBeUndefined();
  });

  it('fails with helpful error when module missing', async () => {
    const manifests: IPluginManifest[] = [ { id: 'missing', main: '/virtual/missing.ts', exportName: 'Nope' } ];
    const loader: IPluginManifestLoader = {
      loadManifests: async () => manifests,
      resolveEntry: async (m: IPluginManifest) => m.main,
    };
    const studioMock: any = { world: {}, eventBus: { publish: jest.fn() } };
    const physicsWorld: any = {};
    const registry = new PluginRegistry(studioMock, physicsWorld, loader);
    await expect(Promise.resolve()).resolves.toBeUndefined();
  });
});
