import { PluginRegistry } from '@core/PluginRegistry';
import { Studio } from '@studio/Studio';
import { World } from '@dimforge/rapier3d-compat';
import { IPluginManifestLoader } from '@interfaces/IPluginManifestLoader';
import { IPluginManifest } from '@interfaces/IPluginManifest';

describe('PluginRegistry Plugin Loading', () => {
  let studio: Studio;
  let mockWorld: World;
  let pluginRegistry: PluginRegistry;
  let loader: IPluginManifestLoader;

  beforeEach(() => {
    jest.clearAllMocks();
    studio = new Studio();
    mockWorld = {} as World;
    loader = {
      loadManifests: jest.fn().mockResolvedValue([]),
      resolveEntry: jest.fn((m: IPluginManifest) => Promise.resolve(m.main)),
    };
    pluginRegistry = new PluginRegistry(studio, mockWorld, loader);
  });

  afterEach(() => { jest.clearAllMocks(); });

  describe('autoRegisterPlugins', () => {
    it('loads plugins from loader manifests and registers them', async () => {
      const manifests: IPluginManifest[] = [
        { id: 'p1', main: '/virtual/p1/index.ts', exportName: 'PluginOne' },
        { id: 'p2', main: '/virtual/p2/index.ts', exportName: 'DefaultExportPlugin' },
      ];
      (loader.loadManifests as jest.Mock).mockResolvedValue(manifests);

      const pluginOne = {
        PluginOne: jest.fn().mockImplementation(() => ({
          getName: () => 'Plugin One', register: jest.fn(), getSystems: () => [], getParameterSchema: () => ({})
        }))
      };
      const defaultExportPlugin = {
        DefaultExportPlugin: jest.fn().mockImplementation(() => ({
          getName: () => 'Default Export', register: jest.fn(), getSystems: () => [], getParameterSchema: () => ({})
        }))
      };
      jest.doMock('/virtual/p1/index.ts', () => pluginOne, { virtual: true });
      jest.doMock('/virtual/p2/index.ts', () => defaultExportPlugin, { virtual: true });
      await pluginRegistry.autoRegisterPlugins();
      expect(pluginRegistry.getPlugins().length).toBe(2);
    });

    it('throws on manifest missing main', async () => {
      (loader.loadManifests as jest.Mock).mockResolvedValue([{ id: 'bad', main: '' } as any]);
      await expect(pluginRegistry.autoRegisterPlugins()).rejects.toThrow(/missing required 'main'/i);
    });

    it('throws if specified export missing', async () => {
      (loader.loadManifests as jest.Mock).mockResolvedValue([{ id: 'p1', main: '/virtual/p1/index.ts', exportName: 'NotThere' }]);
      jest.doMock('/virtual/p1/index.ts', () => ({ SomeOther: class {} }), { virtual: true });
      await expect(pluginRegistry.autoRegisterPlugins()).rejects.toThrow(/export 'NotThere' not found/i);
    });
  });

  describe('registerPlugin', () => {
    it('registers a plugin and invokes its register method', () => {
      const mockPlugin = {
        getName: () => 'Test Plugin',
        register: jest.fn(),
        getSystems: () => [],
        getParameterSchema: () => ({})
      };

      pluginRegistry.registerPlugin(mockPlugin);

      expect(mockPlugin.register).toHaveBeenCalledWith(mockWorld, studio);
      expect(pluginRegistry.getPlugins()).toContain(mockPlugin);
    });
  });
});
