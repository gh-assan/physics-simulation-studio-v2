import { Studio } from "@studio/Studio";

jest.mock("@core/GraphicsManager", () => ({
  GraphicsManager: jest.fn().mockImplementation(() => ({
    addRenderCallback: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    getScene: jest.fn(() => ({
      children: [],
      remove: jest.fn(),
    })),
    attachVisualEffects: jest.fn(),
  })),
}));

jest.mock("@core/PhysicsEngine", () => ({
  PhysicsEngine: jest.fn().mockImplementation(() => ({
    init: jest.fn().mockResolvedValue(undefined),
    isInitialized: jest.fn(() => true),
    getWorld: jest.fn(() => ({
      /* mock physics world */
    })),
  })),
}));

jest.mock("@core/UIManager");
jest.mock("@core/World", () => ({
  World: jest.fn().mockImplementation(() => ({
    addEntity: jest.fn(),
    getEntities: jest.fn(() => []),
    removeEntity: jest.fn(),
    clear: jest.fn(),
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
 * Scene Interaction spec:
 * - Expect ability to select an entity by id and emit event 'entity-selected' with { id }
 * - Expect ability to reset scene which clears world entities and removes meshes, emitting 'scene-reset'
 */
describe("Scene Interaction", () => {
  let studio: Studio;
  let graphicsMock: any;
  let scene: any;

  beforeEach(async () => {
    scene = {
      children: [{ name: "mesh-1" }, { name: "mesh-2" }],
      remove: jest.fn(),
    };
    graphicsMock = {
      addRenderCallback: jest.fn(),
      start: jest.fn(),
      stop: jest.fn(),
      getScene: jest.fn(() => scene),
      highlightSelection: jest.fn(),
      attachVisualEffects: jest.fn(),
    };
    (
      require("@core/GraphicsManager") as any
    ).GraphicsManager.mockImplementation(() => graphicsMock);

    studio = new Studio();
    await studio.start();
  });

  it("selects an entity and emits event", () => {
    const spy = jest.fn();
    studio.eventBus.subscribe("entity-selected", spy);
    // Call public method to select entity
    studio.selectEntity("entity-123");
    expect(spy).toHaveBeenCalledWith({ id: "entity-123" });
  });

  it("resets the scene removing meshes and emitting event", () => {
    const spy = jest.fn();
    studio.eventBus.subscribe("scene-reset", spy);
    studio.resetScene();
    expect(scene.remove).toHaveBeenCalledTimes(2); // removed both meshes
    expect(spy).toHaveBeenCalled();
  });
});
