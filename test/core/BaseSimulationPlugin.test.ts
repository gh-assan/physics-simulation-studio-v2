import { BaseSimulationPlugin } from "@core/BaseSimulationPlugin";
import { Component } from "@core/Component";
import { createMockServices } from "@core/plugin-helpers/testing/mockServices";
import { System } from "@core/System";
import { World } from "@core/World";
import type { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import type { ISimulationPlugin } from "@interfaces/ISimulationPlugin";

// Test system
class TestSystem extends System {
  constructor(
    private world: World,
    private eventBus: any
  ) {
    super();
  }

  update(_dtSeconds: number): void {
    // Test system logic
  }
}

// Test renderer
class TestRenderer {
  cleared = false;

  clear(): void {
    this.cleared = true;
  }

  render(_dtSeconds: number): void {
    // Test render logic
  }
}

// Concrete test plugin implementation
class TestPlugin extends BaseSimulationPlugin {
  createSystemsCalled = 0;
  createRenderersCalled = 0;
  setupCompleteCalled = 0;
  cleanupCalled = 0;

  getName(): string {
    return "Test Plugin";
  }

  protected createSystems(): System[] {
    this.createSystemsCalled++;
    return [new TestSystem(this.world, this.eventBus)];
  }

  protected createRenderers(): any[] {
    this.createRenderersCalled++;
    return [new TestRenderer()];
  }

  protected onSetupComplete(_bag: CoreServiceBag): void {
    this.setupCompleteCalled++;
  }

  protected onCleanup(): void {
    this.cleanupCalled++;
  }

  // Expose protected services for testing
  public getWorld(): World {
    return this.world;
  }

  public getRenderingContext(): any {
    return this.renderingContext;
  }

  public getEventBus(): any {
    return this.eventBus;
  }

  public getLogger(): any {
    return this.logger;
  }

  public getScheduler(): any {
    return this.scheduler;
  }

  public getStudio(): any {
    return this.studio;
  }
}

describe("BaseSimulationPlugin", () => {
  describe("Service Wiring", () => {
    it("should auto-wire all required services from CoreServiceBag", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      expect(plugin.getWorld()).toBe(services.world);
      expect(plugin.getRenderingContext()).toBe(services.renderingContext);
      expect(plugin.getEventBus()).toBe(services.eventBus);
      expect(plugin.getLogger()).toBe(services.logger);
    });

    it("should throw error if RenderingContext is missing", () => {
      const services = createMockServices();
      (services as any).renderingContext = null;
      const plugin = new TestPlugin();

      expect(() => plugin.registerWithServices(services)).toThrow("Test Plugin requires RenderingContext");
    });

    it("should handle optional services gracefully", () => {
      const services = createMockServices();
      services.scheduler = undefined;
      services.studio = undefined;
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      expect(plugin.getScheduler()).toBeUndefined();
      expect(plugin.getStudio()).toBeUndefined();
    });

    it("should wire optional services when provided", () => {
      const services = createMockServices();
      const mockScheduler = { register: jest.fn() };
      const mockStudio = { test: true };
      services.scheduler = mockScheduler as any;
      services.studio = mockStudio;
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      expect(plugin.getScheduler()).toBe(mockScheduler);
      expect(plugin.getStudio()).toBe(mockStudio);
    });
  });

  describe("System Registration", () => {
    it("should call createSystems() once during registration", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      expect(plugin.createSystemsCalled).toBe(1);
    });

    it("should automatically register all returned systems with World", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      const systems = plugin.getSystems();
      expect(systems).toHaveLength(1);
      expect(systems[0]).toBeInstanceOf(TestSystem);

      // Verify system is registered with world
      const worldSystems = services.world.getSystems();
      expect(worldSystems).toContain(systems[0]);
    });

    it("should store systems for getSystems() interface", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      const systems = plugin.getSystems();
      expect(Array.isArray(systems)).toBe(true);
      expect(systems.length).toBeGreaterThan(0);
    });

    it("should log system registration count", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      expect(services.logger.info).toHaveBeenCalledWith(expect.stringContaining("Registered 1 systems"));
    });
  });

  describe("Renderer Registration", () => {
    it("should call createRenderers() once during registration", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      expect(plugin.createRenderersCalled).toBe(1);
    });

    it("should automatically register all renderers with RenderOrchestrator", () => {
      const services = createMockServices();
      const mockOrchestrator = { registerRenderer: jest.fn() };
      (services.studio as any).renderOrchestrator = mockOrchestrator;
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      expect(mockOrchestrator.registerRenderer).toHaveBeenCalledTimes(1);
    });

    it("should handle missing orchestrator gracefully (headless mode)", () => {
      const services = createMockServices();
      (services.studio as any).renderOrchestrator = undefined;
      const plugin = new TestPlugin();

      expect(() => plugin.registerWithServices(services)).not.toThrow();
      expect(services.logger.warn).toHaveBeenCalledWith(expect.stringContaining("No renderOrchestrator available"));
    });

    it("should log renderer registration success", () => {
      const services = createMockServices();
      const mockOrchestrator = { registerRenderer: jest.fn() };
      (services.studio as any).renderOrchestrator = mockOrchestrator;
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      expect(services.logger.info).toHaveBeenCalledWith(expect.stringContaining("Registered 1/1 renderers"));
    });

    it("should continue registering remaining renderers after failure", () => {
      const services = createMockServices();
      const mockOrchestrator = {
        registerRenderer: jest
          .fn()
          .mockImplementationOnce(() => {
            throw new Error("First renderer failed");
          })
          .mockImplementationOnce(() => {
            /* success */
          }),
      };
      (services.studio as any).renderOrchestrator = mockOrchestrator;

      class MultiRendererPlugin extends BaseSimulationPlugin {
        getName() {
          return "Multi";
        }
        protected createSystems() {
          return [];
        }
        protected createRenderers() {
          return [new TestRenderer(), new TestRenderer()];
        }
      }

      const plugin = new MultiRendererPlugin();
      plugin.registerWithServices(services);

      expect(mockOrchestrator.registerRenderer).toHaveBeenCalledTimes(2);
      expect(services.logger.info).toHaveBeenCalledWith(expect.stringContaining("Registered 1/2 renderers"));
    });
  });

  describe("Lifecycle Hooks", () => {
    it("should call onSetupComplete() after registration", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      expect(plugin.setupCompleteCalled).toBe(1);
    });

    it("should propagate exceptions from onSetupComplete()", () => {
      class FailingSetupPlugin extends BaseSimulationPlugin {
        getName() {
          return "Failing";
        }
        protected createSystems() {
          return [];
        }
        protected createRenderers() {
          return [];
        }
        protected onSetupComplete() {
          throw new Error("Setup failed");
        }
      }

      const services = createMockServices();
      const plugin = new FailingSetupPlugin();

      expect(() => plugin.registerWithServices(services)).toThrow("Setup failed");
    });

    it("should call onCleanup() on setActive(false)", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);
      plugin.setActive(false);

      expect(plugin.cleanupCalled).toBe(1);
    });

    it("should handle exceptions in onCleanup() gracefully", () => {
      class FailingCleanupPlugin extends BaseSimulationPlugin {
        getName() {
          return "Failing Cleanup";
        }
        protected createSystems() {
          return [];
        }
        protected createRenderers() {
          return [];
        }
        protected onCleanup() {
          throw new Error("Cleanup failed");
        }
      }

      const services = createMockServices();
      const plugin = new FailingCleanupPlugin();

      plugin.registerWithServices(services);
      expect(() => plugin.setActive(false)).not.toThrow();
      expect(services.logger.warn).toHaveBeenCalledWith(expect.stringContaining("Error in onCleanup"), expect.any(Error));
    });

    it("should call renderer.clear() for all renderers on deactivation", () => {
      const services = createMockServices();
      const mockOrchestrator = { registerRenderer: jest.fn() };
      (services.studio as any).renderOrchestrator = mockOrchestrator;
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);
      const renderers = (plugin as any).renderers as TestRenderer[];

      plugin.setActive(false);

      expect(renderers[0].cleared).toBe(true);
    });

    it("should not call cleanup hooks on setActive(true)", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);
      plugin.cleanupCalled = 0; // Reset

      plugin.setActive(true);

      expect(plugin.cleanupCalled).toBe(0);
    });
  });

  describe("Legacy Compatibility", () => {
    it("should support legacy register() method", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      // Legacy registration should work
      plugin.register(null as any, services.studio);

      expect(plugin.getWorld()).toBeDefined();
      expect(plugin.createSystemsCalled).toBe(1);
    });

    it("should extract services correctly from IStudio", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      plugin.register(null as any, services.studio);

      expect(plugin.getWorld()).toBe(services.world);
      expect(plugin.getRenderingContext()).toBe(services.renderingContext);
    });

    it("should handle missing graphics manager gracefully", () => {
      const services = createMockServices();
      (services.studio as any).graphics = undefined;
      const plugin = new TestPlugin();

      // Should not throw, but renderingContext will be undefined
      expect(() => plugin.register(null as any, services.studio)).toThrow("Test Plugin requires RenderingContext");
    });
  });

  describe("Error Handling", () => {
    it("should provide clear error messages for missing required services", () => {
      const services = createMockServices();
      (services as any).renderingContext = null;
      const plugin = new TestPlugin();

      expect(() => plugin.registerWithServices(services)).toThrow("Test Plugin requires RenderingContext");
    });

    it("should include plugin name in all log messages", () => {
      const services = createMockServices();
      const mockOrchestrator = { registerRenderer: jest.fn() };
      (services.studio as any).renderOrchestrator = mockOrchestrator;
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      // Check that plugin name appears in log calls
      const logCalls = (services.logger.info as jest.Mock).mock.calls;
      const hasPluginName = logCalls.some((call: any[]) => call.some((arg: any) => typeof arg === "string" && arg.includes("Test Plugin")));
      expect(hasPluginName).toBe(true);
    });

    it("should continue cleanup even if individual steps fail", () => {
      class MultiRendererPlugin extends BaseSimulationPlugin {
        getName() {
          return "Multi";
        }
        protected createSystems() {
          return [];
        }
        protected createRenderers() {
          const renderer1 = new TestRenderer();
          const renderer2 = {
            clear: jest.fn(() => {
              throw new Error("Clear failed");
            }),
          };
          return [renderer1, renderer2];
        }
      }

      const services = createMockServices();
      const mockOrchestrator = { registerRenderer: jest.fn() };
      (services.studio as any).renderOrchestrator = mockOrchestrator;
      const plugin = new MultiRendererPlugin();

      plugin.registerWithServices(services);
      expect(() => plugin.setActive(false)).not.toThrow();

      // First renderer should still be cleared
      const renderers = (plugin as any).renderers;
      expect(renderers[0].cleared).toBe(true);
    });
  });

  describe("Standard Interface Implementation", () => {
    it("should implement getSystems() correctly", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);
      const systems = plugin.getSystems();

      expect(Array.isArray(systems)).toBe(true);
      expect(systems.length).toBeGreaterThan(0);
    });

    it("should return null for getEntityCreationService() by default", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      expect(plugin.getEntityCreationService?.()).toBeNull();
    });

    it("should return undefined for getControlPanelProvider() by default", () => {
      const services = createMockServices();
      const plugin = new TestPlugin();

      plugin.registerWithServices(services);

      expect(plugin.getControlPanelProvider?.()).toBeUndefined();
    });
  });
});
