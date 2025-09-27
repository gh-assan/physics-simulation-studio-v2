import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { Studio } from "@studio/Studio";

// Mock pieces that would otherwise rely on real rendering/physics heavy deps
jest.mock("@core/GraphicsManager", () => ({
  GraphicsManager: jest.fn().mockImplementation(() => ({
    addRenderCallback: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    getCamera: jest.fn(() => ({})),
    getScene: jest.fn(() => ({ children: [] })),
    highlightSelection: jest.fn(),
    flashCollision: jest.fn(),
    attachVisualEffects: jest.fn(),
    createPhysicsObject: jest.fn(),
    setBackgroundColor: jest.fn(),
  })),
}));

jest.mock("@core/PhysicsEngine", () => ({
  PhysicsEngine: jest.fn().mockImplementation(() => ({
    init: jest.fn().mockResolvedValue(undefined),
    isInitialized: jest.fn(() => true),
    getWorld: jest.fn(() => ({})),
    step: jest.fn(),
    getTimestep: jest.fn(() => 1 / 60),
    setTimestep: jest.fn(),
    getGravity: jest.fn(() => ({ x: 0, y: -9.81, z: 0 })),
    setGravity: jest.fn(),
  })),
}));

jest.mock("@core/RenderOrchestrator", () => ({
  RenderOrchestrator: jest
    .fn()
    .mockImplementation(() => ({
      update: jest.fn(),
      registerRenderer: jest.fn(),
    })),
}));
jest.mock("@core/VisibilityOrchestrator");

// Provide a minimal UIManager so that we exercise real buildScene('tower')->createPhysicsObject path once service is wired.
jest.mock("@core/UIManager", () => ({
  UIManager: jest.fn().mockImplementation(() => ({
    setEntityCreationService: jest.fn(function (
      this: any,
      svc: IEntityCreationService,
    ) {
      this._svc = svc;
    }),
    setupPluginSelection: jest.fn(),
    setupApplicationSettings: jest.fn(),
    setupSimulationControls: jest.fn(),
    setupPhysicsSettings: jest.fn(),
    setupDemoScenes: jest.fn(),
    createPhysicsObject: jest.fn(function (this: any, params: any) {
      if (!this._svc) throw new Error("no svc");
      return this._svc.createPhysicsObject(params);
    }),
  })),
}));

// Mock World to capture added entities
jest.mock("@core/World", () => ({
  World: jest.fn().mockImplementation(() => ({
    addEntity: jest.fn(),
    getEntities: jest.fn(() => []),
    addSystem: jest.fn(),
    getSystems: jest.fn(() => []),
    clear: jest.fn(),
  })),
}));

// Use real composite creation service logic (no mock) so we validate wiring path.

// IMPORTANT: Do NOT mock PluginRegistry so that fallback branch (no manifest loader) executes and registers RigidBodyPlugin.

/**
 * Fallback Plugin Registration Spec
 * ---------------------------------
 * When Studio starts with no manifest loader injected, it should attempt a fallback
 * registration of the RigidBodyPlugin so that an IEntityCreationService becomes available.
 * This test asserts that buildScene('tower') executes without throwing and emits demo-scene-built.
 */

describe("Studio fallback plugin registration", () => {
  it('provides entity creation service allowing buildScene("tower")', async () => {
    const studio = new Studio();

    const events: any[] = [];
    studio.eventBus.subscribe("demo-scene-built", (p: any) => events.push(p));

    await studio.start(); // triggers fallback

    // Should build scene without throwing
    const result = await (studio as any).buildScene("tower", {
      rows: 2,
      blocksPerRow: 2,
      spacing: 1.1,
      jitter: 0,
    });
    expect(result.success).toBe(true);

    // Event should be emitted with total = rows * blocksPerRow
    expect(events.length).toBe(1);
    expect(events[0].total).toBe(4);
  });
});
