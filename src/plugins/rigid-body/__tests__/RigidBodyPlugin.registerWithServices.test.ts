import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { RigidBodyPlugin } from "@plugins/rigid-body/index";
import { createLogger, createMockPhysicsEngine, createMockWorld, createStudioStub } from "./helpers/testUtils";

/**
 * Task24: registerWithServices migration
 * Verifies new service-bag registration path delegates to unified setup
 */
describe("RigidBodyPlugin.registerWithServices", () => {
  it("registers systems via service bag path", () => {
    const mockWorld: any = createMockWorld();
    const mockPhysics: any = createMockPhysicsEngine();
    const logger = createLogger();
    const studioStub: any = createStudioStub(mockWorld, mockPhysics, logger);

    // Phase 5: Need to provide RenderingContext (mock it)
    const mockRenderingContext: any = {
      registry: { create: jest.fn(), get: jest.fn(), dispose: jest.fn() },
      geometry: { acquire: jest.fn() },
      infrastructure: { ensureInfrastructure: jest.fn() },
    };

    const mockEventBus: any = {
      subscribe: jest.fn(),
      publish: jest.fn(),
    };

    const bag: CoreServiceBag = {
      logger,
      eventBus: mockEventBus,
      world: mockWorld,
      renderingContext: mockRenderingContext,
      physicsEngine: mockPhysics,
      runtimeLoops: [],
      controlPanelProviders: [],
      studio: studioStub,
    };
    const plugin = new RigidBodyPlugin(mockPhysics, mockWorld);
    plugin.registerWithServices(bag);
    expect(mockWorld.addSystem).toHaveBeenCalledTimes(5);
  });
});
