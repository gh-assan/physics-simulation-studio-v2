import { Studio } from '../../src/studio/Studio';

/**
 * Mouse Picking Spec (initial slice):
 * - When user clicks at screen coords corresponding to a mesh, studio publishes 'entity-selected' and highlights that entity.
 * - If click hits nothing, selection cleared and highlight removed.
 * - We simulate by stubbing GraphicsManager.getScene() to return a scene with meshes that have userData.entityId.
 */

describe('Mouse Picking', () => {
  let studio: Studio;
  let graphicsMock: any;
  let scene: any;
  let raycastMock: jest.Mock;
  let hitMesh: any;

  beforeEach(async () => {
    hitMesh = { userData: { entityId: 'ent-1' } };
    scene = { children: [hitMesh], add: jest.fn(), remove: jest.fn() };
    raycastMock = jest.fn();

    graphicsMock = {
      addRenderCallback: jest.fn(),
      start: jest.fn(),
      stop: jest.fn(),
      getScene: jest.fn(() => scene),
      highlightSelection: jest.fn(),
    };

    jest.resetModules();
    jest.doMock('three', () => {
      const original = jest.requireActual('three');
      return {
        ...original,
        Raycaster: jest.fn().mockImplementation(() => ({
          setFromCamera: jest.fn(),
          intersectObjects: raycastMock,
        })),
        Vector2: original.Vector2,
      };
    });

    jest.doMock('@core/GraphicsManager', () => ({
      GraphicsManager: jest.fn().mockImplementation(() => graphicsMock),
    }));
    jest.doMock('@core/PhysicsEngine', () => ({
      PhysicsEngine: jest.fn().mockImplementation(() => ({
        init: jest.fn().mockResolvedValue(undefined),
        isInitialized: jest.fn(() => true),
        getWorld: jest.fn(() => ({})),
      })),
    }));
    jest.doMock('@core/UIManager');
    jest.doMock('@core/World', () => ({ World: jest.fn().mockImplementation(() => ({ getEntities: jest.fn(() => []) })) }));
    jest.doMock('@core/RenderOrchestrator', () => ({ RenderOrchestrator: jest.fn().mockImplementation(() => ({ update: jest.fn() })) }));
    jest.doMock('@core/VisibilityOrchestrator');
    jest.doMock('@core/PluginRegistry', () => ({ PluginRegistry: jest.fn().mockImplementation(() => ({ autoRegisterPlugins: jest.fn().mockResolvedValue(undefined), getPlugins: jest.fn(() => []) })) }));

    const { Studio: FreshStudio } = await import('../../src/studio/Studio');
    studio = new FreshStudio();
    await studio.start();
  });

  it('selects mesh on click via raycast', () => {
    const selectSpy = jest.fn();
    studio.eventBus.subscribe('entity-selected', selectSpy);

    // Simulate raycast hit
    raycastMock.mockReturnValueOnce([{ object: hitMesh }]);

    // @ts-ignore invoke internal method (to be implemented)
    studio.handlePointerDown({ clientX: 100, clientY: 50, target: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 100 }) } });

    expect(selectSpy).toHaveBeenCalledWith({ id: 'ent-1' });
    expect(graphicsMock.highlightSelection).toHaveBeenCalledWith('ent-1');
  });

  it('clears selection on empty click', () => {
    const selectSpy = jest.fn();
    studio.eventBus.subscribe('entity-selected', selectSpy);

    // Provide an existing selection first
    // @ts-ignore
    studio.selectEntity('ent-1');

    raycastMock.mockReturnValueOnce([]); // no hits
    // @ts-ignore
    studio.handlePointerDown({ clientX: 10, clientY: 10, target: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) } });

    expect(studio.getSelectedEntityId()).toBeNull();
  });
});
