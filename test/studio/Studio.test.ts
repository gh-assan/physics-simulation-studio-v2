import { PhysicsEngine } from "@core/PhysicsEngine";
import { Studio } from "@studio/Studio";

// Mock the core modules to avoid initialization issues in tests
jest.mock("@core/GraphicsManager");
jest.mock("@core/PhysicsEngine", () => {
  const mockPhysicsEngineInstance = {
    init: jest.fn().mockResolvedValue(undefined),
    isInitialized: jest.fn(() => true),
    getWorld: jest.fn(() => ({})),
    step: jest.fn(),
    setGravity: jest.fn(),
    getGravity: jest.fn(() => ({ x: 0, y: -9.81, z: 0 })),
    setTimestep: jest.fn(),
    getTimestep: jest.fn(() => 1 / 60),
  };
  return {
    PhysicsEngine: jest.fn(() => mockPhysicsEngineInstance),
  };
});
jest.mock("@core/UIManager");
jest.mock("@core/World");
jest.mock("@core/RenderOrchestrator");
jest.mock("@core/VisibilityOrchestrator");
jest.mock("@core/PluginRegistry");

describe("Studio Application Loop", () => {
  let studio: Studio;
  let _mockPhysicsEngine: jest.Mocked<PhysicsEngine>;

  beforeEach(() => {
    studio = new Studio();
    // Get the instance of the mocked PhysicsEngine
    _mockPhysicsEngine = studio.physics as jest.Mocked<PhysicsEngine>;
  });

  it("should be initialized", () => {
    expect(studio).toBeDefined();
  });

  it("should have proper delta time calculation", () => {
    expect(typeof studio.getDeltaTime).toBe("function");
    const deltaTime = studio.getDeltaTime();
    expect(deltaTime).toBeGreaterThan(0);
    expect(deltaTime).toBeLessThan(1); // Should be a reasonable frame time
  });

  it("should support pause and resume functionality", () => {
    expect(typeof studio.pause).toBe("function");
    expect(typeof studio.resume).toBe("function");
    expect(typeof studio.isPaused).toBe("function");

    expect(studio.isPaused()).toBe(false); // Should not be paused initially

    studio.pause();
    expect(studio.isPaused()).toBe(true);

    studio.resume();
    expect(studio.isPaused()).toBe(false);
  });

  it("should track performance metrics", () => {
    expect(typeof studio.getPerformanceMetrics).toBe("function");
    const metrics = studio.getPerformanceMetrics();
    expect(metrics).toHaveProperty("fps");
    expect(metrics).toHaveProperty("frameTime");
    expect(metrics).toHaveProperty("totalFrames");
  });

  it("should advance simulation via world.run (PhysicsSystem owns stepping)", async () => {
    await studio.start();
    const _worldRun = (studio.world as any).run || jest.fn();
    if (!(studio.world as any).run) {
      (studio.world as any).run = jest.fn();
    } else {
      jest.spyOn(studio.world as any, "run");
    }
    const renderCallback = (studio.graphics.addRenderCallback as jest.Mock).mock
      .calls[0][0];
    renderCallback(0.016);
    expect((studio.world as any).run).toHaveBeenCalled();
  });
});
