import { Studio } from "@studio/Studio";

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
  })),
}));

jest.mock("@core/PhysicsEngine", () => ({
  PhysicsEngine: jest.fn().mockImplementation(() => ({
    init: jest.fn().mockResolvedValue(undefined),
    isInitialized: jest.fn(() => true),
    getWorld: jest.fn(() => ({})),
    step: jest.fn(),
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
 * Simulation Controls spec: expects Studio to expose time scaling and single-step
 * behavior. We'll simulate internal render callback manually.
 */
describe("Simulation Controls", () => {
  let studio: Studio;
  let renderCb: ((dt: number) => void) | undefined;
  let graphicsMock: any;
  let orchestratorMock: any;

  beforeEach(async () => {
    // Spy on existing performance.now
    const nowSpy = jest.spyOn(performance, "now");
    nowSpy.mockReset();
    // Sequence of frame times (ms): start, frame1, frame2, frame3...
    nowSpy
      .mockReturnValueOnce(1000) // start sets lastFrameTime
      .mockReturnValueOnce(1016) // first frame: 16ms
      .mockReturnValueOnce(1032) // second frame: another 16ms
      .mockReturnValue(1048); // subsequent frames default

    const addRenderCallback = jest.fn((cb: any) => {
      renderCb = cb;
    });
    graphicsMock = {
      addRenderCallback,
      start: jest.fn(),
      stop: jest.fn(),
      getCamera: jest.fn(() => ({})),
      getScene: jest.fn(() => ({ children: [] })),
      highlightSelection: jest.fn(),
      flashCollision: jest.fn(),
      attachVisualEffects: jest.fn(),
    };

    (
      require("@core/GraphicsManager") as any
    ).GraphicsManager.mockImplementation(() => graphicsMock);
    orchestratorMock = { update: jest.fn() };
    (
      require("@core/RenderOrchestrator") as any
    ).RenderOrchestrator.mockImplementation(() => orchestratorMock);

    studio = new Studio();
    await studio.start();
  });

  it("applies time scale to delta", () => {
    expect(renderCb).toBeDefined();
    studio.setTimeScale?.(2); // double speed
    renderCb!(0); // dt ignored; Studio computes its own
    expect(orchestratorMock.update).toHaveBeenCalled();
    const passedDt = orchestratorMock.update.mock.calls[0][1];
    // 16ms -> 0.016s * 2 = 0.032
    expect(passedDt).toBeCloseTo(0.032, 3);
  });

  it("does not update when paused until stepOnce is invoked", () => {
    studio.pause();
    renderCb!(0);
    expect(orchestratorMock.update).not.toHaveBeenCalled();

    studio.stepOnce?.();
    renderCb!(0);
    expect(orchestratorMock.update).toHaveBeenCalledTimes(1);

    // Further frames while still paused do nothing
    renderCb!(0);
    expect(orchestratorMock.update).toHaveBeenCalledTimes(1);
  });
});
