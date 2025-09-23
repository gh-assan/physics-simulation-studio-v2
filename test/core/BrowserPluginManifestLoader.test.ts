import { PluginRegistry } from '@core/PluginRegistry';
import { IPluginManifest } from '@interfaces/IPluginManifest';
import { createBrowserPluginManifestLoader } from '@infrastructure/BrowserPluginManifestLoader';

/**
 * This spec simulates a browser environment using a synthetic loader that relies on a resolver map
 * (similar to Vite's import.meta.glob). We enforce explicit exportName and proper error messages.
 */

describe('BrowserPluginManifestLoader behavior', () => {
  function makeStudio() {
    return { world: {}, eventBus: { publish: jest.fn() } } as any;
  }

  it('registers plugins using provided resolver map (success path)', async () => {
    const manifests: IPluginManifest[] = [
      { id: 'b1', main: '/virtual/browser/b1.ts', exportName: 'BrowserPluginOne', displayName: 'Browser Plugin One' }
    ];
    const modules: Record<string, any> = {
      '/virtual/browser/b1.ts': { BrowserPluginOne: class { getName(){return 'Browser Plugin One';} register(){} getSystems(){return [];} getParameterSchema(){return null;} } }
    };
    const loader = createBrowserPluginManifestLoader(manifests, modules);
    const registry = new PluginRegistry(makeStudio(), {} as any, loader, async (spec: string) => {
      if (!(spec in modules)) throw new Error('No module found for spec: ' + spec);
      return modules[spec];
    });
    await registry.autoRegisterPlugins();
    expect(registry.getPlugins().length).toBe(1);
    expect(registry.getPlugins()[0].getName()).toBe('Browser Plugin One');
  });

  it('throws helpful error when module spec missing in resolver map', async () => {
    const manifests: IPluginManifest[] = [ { id: 'missing', main: '/virtual/missing.ts', exportName: 'Nope', displayName: 'Missing' } ];
    const modules: Record<string, any> = { };
    const loader = createBrowserPluginManifestLoader(manifests, modules);
    const registry = new PluginRegistry(makeStudio(), {} as any, loader, async (spec: string) => {
      if (!(spec in modules)) throw new Error(`No module found for spec: ${spec}`);
      return modules[spec];
    });
    await expect(registry.autoRegisterPlugins()).rejects.toThrow(/No module found/);
  });
});
