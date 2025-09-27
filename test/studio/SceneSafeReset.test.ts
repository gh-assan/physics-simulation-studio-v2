import { Studio } from "@studio/Studio";

/**
 * Safe Scene Reset Spec (expected FAIL initially):
 * After calling resetScene (future SafeSceneReset service), infrastructure objects like lights & grid helper remain.
 * We approximate by checking that scene still contains at least one AmbientLight, one DirectionalLight, and a GridHelper.
 */

describe("Studio Safe Scene Reset (expected FAIL until infrastructure preserved)", () => {
  let studio: Studio;
  let graphicsMock: any;
  let ambient: any;
  let directional: any;
  let grid: any;
  let entityMesh: any;

  beforeEach(async () => {
    ambient = { type: "AmbientLight" };
    directional = { type: "DirectionalLight" };
    grid = { type: "GridHelper" };
    entityMesh = { type: "Mesh", userData: { entityId: "e1" } };
    const sceneChildren: any[] = [ambient, directional, grid, entityMesh];
    const scene = {
      children: sceneChildren,
      remove: (obj: any) => {
        const idx = sceneChildren.indexOf(obj);
        if (idx >= 0) sceneChildren.splice(idx, 1);
      },
      add: (obj: any) => {
        sceneChildren.push(obj);
      },
    };
    graphicsMock = {
      addRenderCallback: jest.fn(),
      start: jest.fn(),
      stop: jest.fn(),
      getScene: jest.fn(() => scene),
      getCamera: jest.fn(() => ({})),
      highlightSelection: jest.fn(),
      flashCollision: jest.fn(),
      attachVisualEffects: jest.fn(),
    };
    jest.doMock("@core/GraphicsManager", () => ({
      GraphicsManager: jest.fn().mockImplementation(() => graphicsMock),
    }));
    jest.doMock("@core/PhysicsEngine", () => ({
      PhysicsEngine: jest
        .fn()
        .mockImplementation(() => ({
          init: jest.fn().mockResolvedValue(undefined),
          isInitialized: jest.fn(() => true),
          getWorld: jest.fn(() => ({})),
        })),
    }));
    jest.doMock("@core/UIManager");
    jest.doMock("@core/World", () => ({
      World: jest
        .fn()
        .mockImplementation(() => ({
          clear: jest.fn(),
          getEntities: jest.fn(() => []),
        })),
    }));
    jest.doMock("@core/RenderOrchestrator", () => ({
      RenderOrchestrator: jest
        .fn()
        .mockImplementation(() => ({ update: jest.fn() })),
    }));
    jest.doMock("@core/VisibilityOrchestrator");
    jest.doMock("@core/PluginRegistry", () => ({
      PluginRegistry: jest
        .fn()
        .mockImplementation(() => ({
          autoRegisterPlugins: jest.fn().mockResolvedValue(undefined),
          getPlugins: jest.fn(() => []),
        })),
    }));
    const { Studio: Fresh } = await import("@studio/Studio");
    studio = new Fresh();
    await studio.start();
  });

  it("resetScene preserves infrastructure objects", () => {
    // Act
    studio.resetScene();
    const scene = graphicsMock.getScene();
    const types = scene.children.map((c: any) => c.type);
    expect(types).toContain("AmbientLight");
    expect(types).toContain("DirectionalLight");
    expect(types).toContain("GridHelper");
  });
});
