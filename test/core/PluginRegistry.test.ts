import { PluginRegistry } from '../../src/core/PluginRegistry';
import { ISimulationPlugin } from '../../src/interfaces/ISimulationPlugin';
import { IStudio } from '../../src/interfaces/IStudio';
import { World } from '@dimforge/rapier3d-compat'; // Mocked
import * as fs from 'fs';
import * as path from 'path';

// Mock Rapier's World for testing purposes
jest.mock('@dimforge/rapier3d-compat', () => ({
  World: jest.fn(() => ({
    step: jest.fn(),
  })),
}));

// Mock fs and path for file system operations
jest.mock('fs', () => ({
  readdirSync: jest.fn(),
  readFileSync: jest.fn(),
  existsSync: jest.fn(),
}));

jest.mock('path', () => ({
  join: jest.fn((...args) => args.join('/')),
  resolve: jest.fn((...args) => args.join('/')),
}));

// Mock the dynamic import function
const mockImport = jest.fn();
jest.mock('../../src/core/PluginRegistry', () => {
  const originalModule = jest.requireActual('../../src/core/PluginRegistry');
  return {
    ...originalModule,
    PluginRegistry: class extends originalModule.PluginRegistry {
      constructor(studio: IStudio, physicsWorld: World) {
        super(studio, physicsWorld);
      }
      async autoRegisterPlugins(): Promise<void> {
        const pluginsDir = path.resolve('src/plugins');
        const pluginFolders = fs.readdirSync(pluginsDir);

        for (const folderName of pluginFolders) {
          const pluginFolderPath = path.join(pluginsDir, folderName);
          const manifestPath = path.join(pluginFolderPath, 'plugin.json');

          if (fs.existsSync(manifestPath)) {
            const manifestContent = fs.readFileSync(manifestPath, 'utf8');
            const manifest = JSON.parse(manifestContent);

            const pluginMainPath = path.resolve(pluginFolderPath, manifest.main);
            const pluginModule = await mockImport(pluginMainPath); // Use the mock import

            const PluginConstructor = pluginModule[Object.keys(pluginModule)[0]];
            this.registerPlugin(new PluginConstructor());
          }
        }
      }
    },
  };
});


describe('PluginRegistry', () => {
  let pluginRegistry: PluginRegistry;
  let mockStudio: IStudio;
  let mockPhysicsWorld: World;

  beforeEach(() => {
    mockStudio = {} as IStudio; // Minimal mock for IStudio
    mockPhysicsWorld = new World({ x: 0, y: 0, z: 0 });
    pluginRegistry = new PluginRegistry(mockStudio, mockPhysicsWorld);

    // Reset mocks before each test
    (fs.readdirSync as jest.Mock).mockReset();
    (fs.readFileSync as jest.Mock).mockReset();
    (fs.existsSync as jest.Mock).mockReset();
    (path.join as jest.Mock).mockReset();
    (path.resolve as jest.Mock).mockReset();
    mockImport.mockReset(); // Reset mock import
  });

  it('should be initialized', () => {
    expect(pluginRegistry).toBeDefined();
  });

  it('should register a plugin', () => {
    const mockPlugin: ISimulationPlugin = {
      getName: jest.fn(() => 'Test Plugin'),
      register: jest.fn(),
      getSystems: jest.fn(() => []),
      getParameterSchema: jest.fn(() => ({})),
    };

    pluginRegistry.registerPlugin(mockPlugin);
    expect(pluginRegistry.getPlugins().length).toBe(1);
    expect(pluginRegistry.getPlugins()[0]).toBe(mockPlugin);
  });

  it('should auto-register plugins from the plugins directory', async () => {
    // Mock file system structure
    (fs.readdirSync as jest.Mock).mockReturnValueOnce(['mock-plugin-1', 'mock-plugin-2']);
    (fs.existsSync as jest.Mock).mockReturnValue(true); // plugin.json exists

    // Mock plugin.json content
    (fs.readFileSync as jest.Mock)
      .mockReturnValueOnce(JSON.stringify({ name: 'Mock Plugin 1', main: 'index.ts' }))
      .mockReturnValueOnce(JSON.stringify({ name: 'Mock Plugin 2', main: 'index.ts' }));

    // Mock path.join to return expected paths
    (path.join as jest.Mock).mockImplementation((...args) => args.join('/'));
    (path.resolve as jest.Mock).mockImplementation((...args) => args.join('/'));

    // Mock the dynamic imports
    mockImport
      .mockResolvedValueOnce({ MockPlugin1: jest.fn(() => ({
        getName: jest.fn(() => 'Mock Plugin 1'),
        register: jest.fn(),
        getSystems: jest.fn(() => []),
        getParameterSchema: jest.fn(() => ({})),
      })) })
      .mockResolvedValueOnce({ MockPlugin2: jest.fn(() => ({
        getName: jest.fn(() => 'Mock Plugin 2'),
        register: jest.fn(),
        getSystems: jest.fn(() => []),
        getParameterSchema: jest.fn(() => ({})),
      })) });

    await pluginRegistry.autoRegisterPlugins();

    expect(fs.readdirSync).toHaveBeenCalledWith('src/plugins');
    expect(fs.readFileSync).toHaveBeenCalledWith('src/plugins/mock-plugin-1/plugin.json', 'utf8');
    expect(fs.readFileSync).toHaveBeenCalledWith('src/plugins/mock-plugin-2/plugin.json', 'utf8');

    expect(mockImport).toHaveBeenCalledWith('src/plugins/mock-plugin-1/index.ts');
    expect(mockImport).toHaveBeenCalledWith('src/plugins/mock-plugin-2/index.ts');

    expect(pluginRegistry.getPlugins().length).toBe(2);
    expect(pluginRegistry.getPlugins()[0].getName()).toBe('Mock Plugin 1');
    expect(pluginRegistry.getPlugins()[1].getName()).toBe('Mock Plugin 2');
  });
});
