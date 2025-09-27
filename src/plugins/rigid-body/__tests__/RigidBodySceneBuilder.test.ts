// Task 18: RED test for RigidBodySceneBuilder integration via plugin
import { SceneType } from '@interfaces/ISceneBuilder';
import { RigidBodyPlugin } from '@plugins/rigid-body/index';

// Minimal mocks
const physicsEngine: any = { world: {} };
const ecsWorld: any = { addSystem: () => { } };

const eventBusMock = { subscribe: jest.fn(), publish: jest.fn() };
const studioMock: any = {
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
  world: ecsWorld,
  graphics: {},
  eventBus: eventBusMock,
  renderOrchestrator: { registerRenderer: jest.fn() },
};

describe('RigidBodySceneBuilder (Task 18)', () => {
  it('plugin exposes a scene builder that supports tower scene', async () => {
    const plugin = new RigidBodyPlugin(physicsEngine, ecsWorld);
    plugin.register({} as any, studioMock);
    const builder = (plugin as any).getSceneBuilder();
    expect(builder).toBeTruthy();
    expect(builder.canBuildScene(SceneType.TOWER)).toBe(true);
    const result = await builder.buildScene(SceneType.TOWER, {});
    expect(result.success).toBe(true);
    expect(result.entityCount).toBeGreaterThanOrEqual(0);
  });
});
