/** Base test environment factory to consolidate repeated jest.doMock boilerplate across helpers. */
export interface BaseEnvDeps {
  renderingFactory?: () => any;
  worldFactory?: () => any;
  uiFactory?: () => any;
  pluginRegistryFactory?: () => any;
  extraMocks?: () => void;
}

export function createBaseTestEnvironment(deps: BaseEnvDeps = {}) {
  const rendering = deps.renderingFactory
    ? deps.renderingFactory()
    : {
        scene: { children: [] },
        camera: {},
        renderer: { render: jest.fn() },
        selection: { select: jest.fn(), deselect: jest.fn() },
        effects: { flashCollision: jest.fn(), update: jest.fn() },
        registry: { get: jest.fn() },
        infrastructure: {},
      };

  const world = deps.worldFactory ? deps.worldFactory() : { clear: jest.fn(), getEntities: jest.fn(() => []) };
  const ui = deps.uiFactory
    ? deps.uiFactory()
    : {
        setEntityCreationService: jest.fn(),
        setupPluginSelection: jest.fn(),
        setupApplicationSettings: jest.fn(),
        setupSimulationControls: jest.fn(),
        setupPhysicsSettings: jest.fn(),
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

  jest.doMock("@rendering/createRenderingContext", () => ({
    createRenderingContext: jest.fn().mockReturnValue(rendering),
  }));
  jest.doMock("@core/UIManager", () => ({
    UIManager: jest.fn().mockImplementation(() => ui),
  }));
  jest.doMock("@core/World", () => ({
    World: jest.fn().mockImplementation(() => world),
  }));
  jest.doMock("@core/RenderOrchestrator", () => ({
    RenderOrchestrator: jest.fn().mockImplementation(() => ({ update: jest.fn() })),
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

  return { rendering, world, ui, pluginRegistry };
}
