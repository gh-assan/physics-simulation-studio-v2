import { PluginRegistry } from "@core/PluginRegistry";

// Lightweight mock implementations
class MockPlugin {
  public registeredWithServices = false;
  public registeredLegacy = false;
  getName() {
    return "MockPlugin";
  }
  registerWithServices(_bag: any) {
    this.registeredWithServices = true;
  }
  register() {
    this.registeredLegacy = true;
  }
  getEntityCreationService() {
    return null;
  }
}

describe("PluginRegistry service bag integration", () => {
  function makeStudio() {
    const mockRenderingContext = {
      registry: { create: jest.fn(), get: jest.fn(), dispose: jest.fn() },
      geometry: { acquire: jest.fn() },
      materials: { create: jest.fn() },
    };
    return {
      logger: { warn: jest.fn(), info: jest.fn(), error: jest.fn() },
      world: { addSystem: jest.fn() },
      eventBus: {},
      graphics: {
        getRenderingContext: jest.fn().mockReturnValue(mockRenderingContext),
      },
    } as any;
  }

  it("prefers registerWithServices over legacy register when available", () => {
    const studio = makeStudio();
    const registry = new PluginRegistry(studio, {
      /* legacy world handle */
    });
    const plugin = new MockPlugin();
    registry.registerPlugin(plugin as any);
    expect(plugin.registeredWithServices).toBe(true);
    expect(plugin.registeredLegacy).toBe(false);
  });

  it("falls back to legacy register when registerWithServices missing", () => {
    const studio = makeStudio();
    const registry = new PluginRegistry(studio, {});
    const plugin: any = { getName: () => "LegacyPlugin", register: jest.fn(), getEntityCreationService: () => null };
    registry.registerPlugin(plugin);
    expect(plugin.register).toHaveBeenCalled();
  });

  it("registerGenerated uses factoryWithServices when provided", () => {
    const studio = makeStudio();
    const registry = new PluginRegistry(studio, {});
    const factoryWithServices = jest.fn().mockImplementation(() => new MockPlugin()) as unknown as (bag: any) => any;
    const legacyFactory = jest.fn().mockImplementation(() => new MockPlugin()) as unknown as (deps: any) => any;

    registry.registerGenerated([
      {
        id: "mock",
        displayName: "Mock",
        exportName: "Mock",
        factory: legacyFactory as any,
        factoryWithServices: factoryWithServices as any,
      },
    ]);

    expect(factoryWithServices).toHaveBeenCalled();
    expect(legacyFactory).not.toHaveBeenCalled();
  });
});
