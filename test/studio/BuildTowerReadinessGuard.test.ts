import { Studio } from '@studio/Studio';

// Mocks similar to previous test but without relying on fallback path
jest.mock('@core/GraphicsManager', () => ({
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

jest.mock('@core/PhysicsEngine', () => ({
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

jest.mock('@core/RenderOrchestrator', () => ({ RenderOrchestrator: jest.fn().mockImplementation(() => ({ update: jest.fn(), registerRenderer: jest.fn() })) }));
jest.mock('@core/VisibilityOrchestrator');

jest.mock('@core/UIManager', () => ({
  UIManager: jest.fn().mockImplementation(() => ({
    setEntityCreationService: jest.fn(function (this: any, svc: any) { this._svc = svc; }),
    setupPluginSelection: jest.fn(),
    setupApplicationSettings: jest.fn(),
    setupSimulationControls: jest.fn(),
    setupPhysicsSettings: jest.fn(),
    setupDemoScenes: jest.fn(),
    createPhysicsObject: jest.fn(function (this: any, _params: any) {
      if (!this._svc) throw new Error('no svc');
      return this._svc.createPhysicsObject(_params);
    })
  }))
}));

jest.mock('@core/World', () => ({
  World: jest.fn().mockImplementation(() => ({
    addEntity: jest.fn(),
    getEntities: jest.fn(() => []),
    addSystem: jest.fn(),
    getSystems: jest.fn(() => []),
    clear: jest.fn(),
  }))
}));

// PluginDiscovery removed in static index path (Task 14) – no mock required.

describe('Studio buildTower readiness guard', () => {
  it('does not throw when no plugins discovered and returns early', async () => {
    const studio = new Studio();
    await studio.start();
    // Expect buildTower not to throw (guard logs and exits)
    expect(() => studio.buildTower({ rows: 2, blocksPerRow: 2, spacing: 1.1, jitter: 0 })).not.toThrow();
  });
});
