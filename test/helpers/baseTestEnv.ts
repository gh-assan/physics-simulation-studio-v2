/** Base test environment factory to consolidate repeated jest.doMock boilerplate across helpers. */
export interface BaseEnvDeps {
  graphicsFactory?: () => any;
  worldFactory?: () => any;
  uiFactory?: () => any;
  pluginRegistryFactory?: () => any;
  extraMocks?: () => void;
}

export function createBaseTestEnvironment(deps: BaseEnvDeps = {}) {
  const graphics = deps.graphicsFactory
    ? deps.graphicsFactory()
    : {
        addRenderCallback: jest.fn(),
        start: jest.fn(),
        stop: jest.fn(),
        getScene: jest.fn(() => ({ children: [] })),
        getCamera: jest.fn(() => ({})),
        highlightSelection: jest.fn(),
        flashCollision: jest.fn(),
        attachVisualEffects: jest.fn(),
        getMesh: jest.fn(),
      };

  const world = deps.worldFactory
    ? deps.worldFactory()
    : { clear: jest.fn(), getEntities: jest.fn(() => []) };
  const ui = deps.uiFactory
    ? deps.uiFactory()
    : {
        setEntityCreationService: jest.fn(),
        setupPluginSelection: jest.fn(),
        setupApplicationSettings: jest.fn(),
        setupSimulationControls: jest.fn(),
        setupPhysicsSettings: jest.fn(),
        setupDemoScenes: jest.fn(),
        createPhysicsObject: jest.fn((opts: any) => ({
          id: `ent-${Math.random()}`,
        })),
      };
  const pluginRegistry = deps.pluginRegistryFactory
    ? deps.pluginRegistryFactory()
    : {
        autoRegisterPlugins: jest.fn().mockResolvedValue(undefined),
        getPlugins: jest.fn(() => []),
        getEntityCreationServices: jest.fn(() => []),
      };

  jest.doMock("@core/GraphicsManager", () => ({
    GraphicsManager: jest.fn().mockImplementation(() => graphics),
  }));
  jest.doMock("@core/PhysicsEngine", () => ({
    PhysicsEngine: jest.fn().mockImplementation(() => ({
      init: jest.fn().mockResolvedValue(undefined),
      isInitialized: jest.fn(() => true),
      getWorld: jest.fn(() => ({})),
    })),
  }));
  jest.doMock("@core/UIManager", () => ({
    UIManager: jest.fn().mockImplementation(() => ui),
  }));
  jest.doMock("@core/World", () => ({
    World: jest.fn().mockImplementation(() => world),
  }));
  jest.doMock("@core/RenderOrchestrator", () => ({
    RenderOrchestrator: jest
      .fn()
      .mockImplementation(() => ({ update: jest.fn() })),
  }));
  jest.doMock("@core/VisibilityOrchestrator");
  jest.doMock("@core/PluginRegistry", () => ({
    PluginRegistry: jest.fn().mockImplementation(() => pluginRegistry),
  }));
  jest.doMock("@core/VisualEffectsSystem", () => ({
    VisualEffectsSystem: jest.fn().mockImplementation(() => ({
      update: jest.fn(),
      flashCollision: jest.fn(),
    })),
  }));

  if (deps.extraMocks) deps.extraMocks();

  return { graphics, world, ui, pluginRegistry };
}
