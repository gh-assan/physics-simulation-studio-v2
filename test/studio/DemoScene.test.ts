import { Studio } from '../../src/studio/Studio';

jest.mock('@core/GraphicsManager', () => ({
  GraphicsManager: jest.fn().mockImplementation(() => ({
    addRenderCallback: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    getScene: jest.fn(() => ({ children: [], remove: jest.fn(), add: jest.fn() })),
  })),
}));

jest.mock('@core/PhysicsEngine', () => ({
  PhysicsEngine: jest.fn().mockImplementation(() => {
    let gravity = { x: 0, y: -9.81, z: 0 };
    let timestep = 1/60;
    return {
      init: jest.fn().mockResolvedValue(undefined),
      isInitialized: jest.fn(() => true),
      getWorld: jest.fn(() => ({ /* world */ })),
      getGravity: jest.fn(() => gravity),
      setGravity: jest.fn((g:any) => { gravity = { ...g }; }),
      getTimestep: jest.fn(() => timestep),
      setTimestep: jest.fn((dt:number) => { timestep = dt; }),
      step: jest.fn(),
    };
  }),
}));

// Use real UIManager so that createPhysicsObject functions during tower build

jest.mock('@core/World', () => ({ World: jest.fn().mockImplementation(() => ({
  addEntity: jest.fn(function(e:any){ (this as any)._ents = (this as any)._ents||[]; (this as any)._ents.push(e); }),
  getEntities: jest.fn(function(){ return (this as any)._ents||[]; }),
  addSystem: jest.fn(),
  getSystems: jest.fn(() => []),
  run: jest.fn(),
})) }));

jest.mock('@core/RenderOrchestrator', () => ({ RenderOrchestrator: jest.fn().mockImplementation(() => ({ update: jest.fn() })) }));
jest.mock('@core/VisibilityOrchestrator');
jest.mock('@core/PluginRegistry', () => ({ PluginRegistry: jest.fn().mockImplementation(() => ({ autoRegisterPlugins: jest.fn().mockResolvedValue(undefined), getPlugins: jest.fn(() => []) })) }));

/**
 * Demo Scene spec: After starting, a tower builder API should exist (exposed through UI or direct method) that
 * builds rows * blocksPerRow entities and emits 'demo-scene-built' with count.
 */
describe('Demo Scene Tower Builder', () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
  });

  it('builds tower and emits event with correct entity count', () => {
    const spy = jest.fn();
    studio.eventBus.subscribe('demo-scene-built', spy);
  // Use public buildTower API
  studio.buildTower({ rows: 3, blocksPerRow: 4, spacing: 1 });
    // Expect 12 entities added
    const entities = studio.world.getEntities();
    expect(entities.length).toBeGreaterThanOrEqual(12);
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ total: expect.any(Number) }));
    const payload = (spy.mock.calls[0][0]);
    expect(payload.total).toBeGreaterThanOrEqual(12);
  });
});
