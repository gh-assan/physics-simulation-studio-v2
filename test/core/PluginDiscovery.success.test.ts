import { PluginDiscovery } from '@core/PluginDiscovery';

describe('PluginDiscovery success', () => {
  it('recognizes rigid-body plugin from manifests', async () => {
    // Test harness injection path - provide mock module map
    const mockModules = {
      '/src/plugins/rigid-body/index.ts': {
        RigidBodyPlugin: class MockRigidBodyPlugin {}
      }
    };

    const discovery = new PluginDiscovery(mockModules);
    const manifests = await discovery.getManifests();

    // Should discover the rigid-body plugin
    expect(manifests).toHaveLength(1);
    expect(manifests[0]).toEqual({
      id: 'rigid-body',
      main: '/src/plugins/rigid-body/index.ts',
      exportName: 'RigidBodyPlugin',
      displayName: 'Rigid Body'
    });
  });

  it('provides module resolver for discovered plugins', async () => {
    const mockModules = {
      '/src/plugins/rigid-body/index.ts': {
        RigidBodyPlugin: class MockRigidBodyPlugin {}
      }
    };

    const discovery = new PluginDiscovery(mockModules);
    const resolver = discovery.getModuleResolver();

    const module = await resolver('/src/plugins/rigid-body/index.ts');
    expect(module.RigidBodyPlugin).toBeDefined();
  });

  it('sorts manifests deterministically by id', async () => {
    const mockModules = {
      '/src/plugins/zebra-plugin/index.ts': {
        ZebraPlugin: class MockZebraPlugin {}
      },
      '/src/plugins/alpha-plugin/index.ts': {
        AlphaPlugin: class MockAlphaPlugin {}
      },
      '/src/plugins/rigid-body/index.ts': {
        RigidBodyPlugin: class MockRigidBodyPlugin {}
      }
    };

    const discovery = new PluginDiscovery(mockModules);
    const manifests = await discovery.getManifests();

    // Should be sorted alphabetically by id
    expect(manifests.map((m: any) => m.id)).toEqual(['alpha-plugin', 'rigid-body', 'zebra-plugin']);
  });
});
