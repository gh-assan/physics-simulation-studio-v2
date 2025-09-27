import { Studio } from "@studio/Studio";

jest.mock("@core/GraphicsManager", () => ({
  GraphicsManager: jest.fn().mockImplementation(() => ({
    addRenderCallback: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    getScene: jest.fn(() => ({ children: [], remove: jest.fn() })),
    attachVisualEffects: jest.fn(),
  })),
}));

// PhysicsEngine mock with gravity/timestep application tracking
let appliedGravity: { x: number; y: number; z: number } | null = null;
let appliedTimestep: number | null = null;

jest.mock("@core/PhysicsEngine", () => ({
  PhysicsEngine: jest.fn().mockImplementation(() => ({
    init: jest.fn().mockResolvedValue(undefined),
    isInitialized: jest.fn(() => true),
    getWorld: jest.fn(() => ({
      /* world */
    })),
    setGravity: jest.fn((g: any) => {
      appliedGravity = g;
    }),
    getGravity: jest.fn(() => appliedGravity || { x: 0, y: -9.81, z: 0 }),
    setTimestep: jest.fn((dt: number) => {
      appliedTimestep = dt;
    }),
    getTimestep: jest.fn(() => appliedTimestep ?? 1 / 60),
  })),
}));

jest.mock("@core/UIManager");
jest.mock("@core/World", () => ({
  World: jest
    .fn()
    .mockImplementation(() => ({
      addEntity: jest.fn(),
      getEntities: jest.fn(() => []),
      addSystem: jest.fn(),
      getSystems: jest.fn(() => []),
      run: jest.fn(),
    })),
}));
jest.mock("@core/RenderOrchestrator", () => ({
  RenderOrchestrator: jest
    .fn()
    .mockImplementation(() => ({ update: jest.fn() })),
}));
jest.mock("@core/VisibilityOrchestrator");
jest.mock("@core/PluginRegistry", () => ({
  PluginRegistry: jest
    .fn()
    .mockImplementation(() => ({
      autoRegisterPlugins: jest.fn().mockResolvedValue(undefined),
      getPlugins: jest.fn(() => []),
    })),
}));

/**
 * Physics Settings spec: After start, Studio should expose UI method invocation that triggers
 * physics-settings-changed when gravity or timestep updated.
 */
describe("Physics Settings", () => {
  let studio: Studio;

  beforeEach(async () => {
    appliedGravity = null;
    appliedTimestep = null;
    // We'll intercept UIManager instance after creation to call our simulated bindings.
    const uiImpl = require("@core/UIManager");
    // Enhance mock to capture setupPhysicsSettings callback object
    const original = uiImpl.UIManager;
    const controlCapture: any = {};
    (uiImpl.UIManager as any) = jest.fn().mockImplementation(() => {
      return new (class {
        private physicsCb: any;
        getPane() {
          return {};
        }
        setupPluginSelection() {}
        setupApplicationSettings() {}
        setupSimulationControls() {}
        setupPhysicsSettings(api: any) {
          this.physicsCb = api;
          controlCapture.api = api;
        }
        setupDemoScenes() {}
      })();
    });

    studio = new Studio();
    await studio.start();
    // Provide capture for tests
    (studio as any).__physicsSettingsApi = controlCapture.api;
  });

  it("applies gravity change and emits event", () => {
    const spy = jest.fn();
    studio.eventBus.subscribe("physics-settings-changed", spy);
    const api = (studio as any).__physicsSettingsApi;
    expect(api).toBeDefined();
    api.setGravity({ x: 0, y: -5, z: 0 });
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ gravity: { x: 0, y: -5, z: 0 } }),
    );
    expect(appliedGravity).toEqual({ x: 0, y: -5, z: 0 });
  });

  it("applies timestep change and emits event", () => {
    const spy = jest.fn();
    studio.eventBus.subscribe("physics-settings-changed", spy);
    const api = (studio as any).__physicsSettingsApi;
    api.setTimestep(1 / 120);
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ timestep: 1 / 120 }),
    );
    expect(appliedTimestep).toBeCloseTo(1 / 120, 6);
  });
});
