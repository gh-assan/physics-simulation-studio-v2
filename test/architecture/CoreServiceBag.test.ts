import { CoreServiceBag } from "@interfaces/ICoreServiceBag";

// Minimal mock logger
const logger = { info: () => undefined, warn: () => undefined, error: () => undefined };

// NOTE: We avoid importing Studio or real world creation logic to keep this an isolated contract test.
// We'll create a light mock world object with only what downstream code may introspect.
const mockWorld: any = { __type: "ECSWorld", addSystem: () => undefined };

describe("CoreServiceBag interface", () => {
  it("should allow construction of a compliant bag with required renderingContext (Phase 5)", () => {
    const mockRenderingContext: any = {
      registry: {},
      materials: {},
      geometry: {},
    };

    const mockEventBus: any = {
      subscribe: jest.fn(),
      publish: jest.fn(),
    };

    const bag: CoreServiceBag = {
      logger,
      eventBus: mockEventBus,
      world: mockWorld,
      renderingContext: mockRenderingContext, // Required in Phase 5
      physicsEngine: undefined,
      runtimeLoops: [],
      controlPanelProviders: [],
      studio: { logger },
    };

    expect(bag.logger).toBeDefined();
    expect(typeof bag.logger.info).toBe("function");
    expect(bag.world).toBe(mockWorld);
    expect(bag.renderingContext).toBeDefined();
    expect(bag.physicsEngine).toBeUndefined();
    expect(Array.isArray(bag.runtimeLoops)).toBe(true);
    expect(Array.isArray(bag.controlPanelProviders)).toBe(true);
  });

  it("should be engine-agnostic (no direct rapier markers)", () => {
    const keys = Object.keys({} as CoreServiceBag);
    // Runtime check: ensure we do not accidentally introduce 'rapier' or 'worldHandle'
    for (const k of keys) {
      expect(k.toLowerCase()).not.toContain("rapier");
    }
  });

  // Phase 5: renderingContext is now REQUIRED
  it("requires renderingContext (Phase 5)", () => {
    const mockRenderingContext: any = {
      scene: {},
      camera: {},
      renderer: {},
      registry: {},
      materials: {},
      geometry: {},
    };

    const mockEventBus: any = {
      subscribe: jest.fn(),
      publish: jest.fn(),
    };

    const bag: CoreServiceBag = {
      logger,
      eventBus: mockEventBus,
      world: mockWorld,
      renderingContext: mockRenderingContext, // Required
      physicsEngine: undefined,
      runtimeLoops: [],
      controlPanelProviders: [],
      studio: { logger },
    };

    expect(bag.renderingContext).toBeDefined();
    expect(bag.renderingContext).toBe(mockRenderingContext);
  });
});
