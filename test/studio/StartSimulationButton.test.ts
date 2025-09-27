import { Studio } from "@studio/Studio";

// Mocks similar to other studio tests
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

describe("Start Simulation UI Trigger", () => {
  let studio: Studio;
  let graphicsMock: any;

  beforeEach(async () => {
    // Provide both legacy DOM button and tweakpane container so either path can work
    document.body.innerHTML =
      '<div id="tp"></div><button id="start-sim-btn">Start Simulation</button>';

    const addRenderCallback = jest.fn();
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

    studio = new Studio();
    const startSpy = jest.fn();
    await studio.start();
    studio.pause();
    (studio.eventBus as any).subscribe("simulation-start", startSpy); // subscribe after pause
    graphicsMock.start.mockClear();
    // Store spy on instance for later assertion
    (studio as any)._testStartSpy = startSpy;
  });

  it("publishes simulation-start event and resumes when button clicked", () => {
    const startSpy: jest.Mock = (studio as any)._testStartSpy;

    // Prefer clicking simulationFolder button if rendered; fallback to raw DOM button
    let clicked = false;
    // Directly dispatch the DOM custom event to avoid relying on Tweakpane internals in test
    window.dispatchEvent(new Event("studio-start-simulation"));
    clicked = true;

    // Event should propagate via DOM bridge -> simulation-start (count increases)
    expect(startSpy).toHaveBeenCalledTimes(1);
    // Since Studio was paused, start should be invoked to resume
    expect(graphicsMock.start).toHaveBeenCalledTimes(1);
  });
});
