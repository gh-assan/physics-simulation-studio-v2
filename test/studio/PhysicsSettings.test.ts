// Import harness first so its centralized mocks apply before Studio import side effects.
import "../helpers/studioTestHarness";
import { Studio } from "@studio/Studio";
import { createTestStudio } from "../helpers/studioTestHarness";

// Track physics settings via patched engine instance (override after harness mock)
let appliedGravity: { x: number; y: number; z: number } | null = null;
let appliedTimestep: number | null = null;

// Override PhysicsEngine mock implementation to add tracking of gravity/timestep mutations.
(require("@core/PhysicsEngine") as any).PhysicsEngine.mockImplementation(
  () => ({
    init: jest.fn().mockResolvedValue(undefined),
    isInitialized: jest.fn(() => true),
    getWorld: jest.fn(() => ({})),
    setGravity: jest.fn((g: any) => {
      appliedGravity = g;
    }),
    getGravity: jest.fn(() => appliedGravity || { x: 0, y: -9.81, z: 0 }),
    setTimestep: jest.fn((dt: number) => {
      appliedTimestep = dt;
    }),
    getTimestep: jest.fn(() => appliedTimestep ?? 1 / 60),
  }),
);

/**
 * Physics Settings spec: After start, Studio should expose UI method invocation that triggers
 * physics-settings-changed when gravity or timestep updated.
 */
describe("Physics Settings", () => {
  let studio: Studio;
  beforeEach(async () => {
    appliedGravity = null;
    appliedTimestep = null;
    const uiImpl = require("@core/UIManager");
    const controlCapture: any = {};
    (uiImpl.UIManager as any) = jest.fn().mockImplementation(() => {
      return {
        getPane: () => ({}),
        setupPluginSelection: jest.fn(),
        setupApplicationSettings: jest.fn(),
        setupSimulationControls: jest.fn(),
        setupPhysicsSettings: (api: any) => {
          controlCapture.api = api;
        },
        setupDemoScenes: jest.fn(),
      };
    });
    ({ studio } = await createTestStudio());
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
