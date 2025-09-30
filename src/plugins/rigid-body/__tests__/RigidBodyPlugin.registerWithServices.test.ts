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
    const bag: CoreServiceBag = {
      logger,
      world: mockWorld,
      renderingHost: undefined,
      physicsEngine: mockPhysics,
      runtimeLoops: [],
      controlPanelProviders: [],
      studio: studioStub,
    };
    const plugin = new RigidBodyPlugin(mockPhysics, mockWorld);
    // @ts-ignore accessing new incremental API
    plugin.registerWithServices(bag);
    expect(mockWorld.addSystem).toHaveBeenCalledTimes(5);
  });
});
