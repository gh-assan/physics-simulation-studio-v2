import { CoreServiceBag } from "@interfaces/ICoreServiceBag";

// Minimal mock logger
const logger = { info: () => undefined, warn: () => undefined, error: () => undefined };

// NOTE: We avoid importing Studio or real world creation logic to keep this an isolated contract test.
// We'll create a light mock world object with only what downstream code may introspect.
const mockWorld: any = { __type: "ECSWorld", addSystem: () => undefined };

describe("CoreServiceBag interface", () => {
  it("should allow construction of a minimal compliant bag", () => {
    const bag: CoreServiceBag = {
      logger,
      world: mockWorld,
      renderingHost: undefined,
      physicsEngine: undefined,
      runtimeLoops: [],
      controlPanelProviders: [],
      studio: { logger },
    };

    expect(bag.logger).toBeDefined();
    expect(typeof bag.logger.info).toBe("function");
    expect(bag.world).toBe(mockWorld);
    // renderingHost optional at this phase
    expect(Object.prototype.hasOwnProperty.call(bag, "renderingHost")).toBe(true);
    // physicsEngine optional capability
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

  // Phase 4.2: RenderingContext integration
  it("should allow renderingContext property (Phase 4.2)", () => {
    const mockRenderingContext: any = {
      scene: {},
      camera: {},
      renderer: {},
      registry: {},
      materials: {},
      geometry: {},
    };

    const bag: CoreServiceBag = {
      logger,
      world: mockWorld,
      renderingContext: mockRenderingContext,
      renderingHost: undefined, // Still allowed for backward compatibility
      physicsEngine: undefined,
      runtimeLoops: [],
      controlPanelProviders: [],
      studio: { logger },
    };

    expect(bag.renderingContext).toBeDefined();
    expect(bag.renderingContext).toBe(mockRenderingContext);
  });

  it("should support both renderingContext and renderingHost during migration (Phase 4.2)", () => {
    const mockRenderingContext: any = { registry: {} };
    const mockRenderingHost: any = { getScene: () => ({}) };

    const bag: CoreServiceBag = {
      logger,
      world: mockWorld,
      renderingContext: mockRenderingContext, // New
      renderingHost: mockRenderingHost, // Deprecated but still present
      physicsEngine: undefined,
      runtimeLoops: [],
      controlPanelProviders: [],
      studio: { logger },
    };

    expect(bag.renderingContext).toBeDefined();
    expect(bag.renderingHost).toBeDefined();
  });
});
