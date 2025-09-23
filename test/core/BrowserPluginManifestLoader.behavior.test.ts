import { createBrowserPluginManifestLoader } from '@infrastructure/BrowserPluginManifestLoader';
import { PluginRegistry } from '@core/PluginRegistry';
import { Studio } from '@studio/Studio';
import { PhysicsEngine } from '@core/PhysicsEngine';

/**
 * Behavior tests for BrowserPluginManifestLoader via PluginRegistry integration.
 * Validates success path and missing module failure path using injected module map.
 */

describe('BrowserPluginManifestLoader behavior', () => {
  it('loads plugin via injected module map and registers it', async () => {
    class DummyPlugin {
      static displayName = 'Dummy';
      public registered = false;
      register() { this.registered = true; }
      getEntityCreationService?(): any { return undefined; }
    }
    const manifests = [ { id: 'dummy', main: '/plugins/dummy.js', exportName: 'DummyPlugin' } ];
    const moduleMap: Record<string, any> = {
      '/plugins/dummy.js': { DummyPlugin: DummyPlugin }
    };
    const loader = createBrowserPluginManifestLoader(manifests as any, moduleMap);

    const studio = new Studio();
    // init physics to satisfy registry constructor path
    await (studio.physics as PhysicsEngine).init();
  const registry = new PluginRegistry(studio as any, studio.physics.getWorld(), loader, (spec: string) => moduleMap[spec]);
    await registry.autoRegisterPlugins();
    const registered = registry.getPlugins().find(p => (p as any).registered === true);
    expect(registered).toBeTruthy();
  });

  it('throws clear error when module spec not found', async () => {
    const manifests = [ { id: 'missing', main: '/plugins/missing.js', exportName: 'MissingPlugin' } ];
    const moduleMap: Record<string, any> = {}; // empty => resolution failure
    const loader = createBrowserPluginManifestLoader(manifests as any, moduleMap);
    await expect(loader.loadModule(manifests[0] as any)).rejects.toThrow('No module found for spec: /plugins/missing.js');
  });
});
