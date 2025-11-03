import { FrameLoopManager } from "@core/FrameLoopManager";

describe("FrameLoopManager", () => {
  let frameLoopManager: FrameLoopManager;
  let requestAnimationFrameSpy: jest.SpyInstance;
  let cancelAnimationFrameSpy: jest.SpyInstance;
  let animationFrameMap: Map<number, FrameRequestCallback>; // Map id to callback
  let animationFrameIdCounter: number;

  beforeEach(() => {
    animationFrameMap = new Map();
    animationFrameIdCounter = 0;

    requestAnimationFrameSpy = jest.spyOn(window, "requestAnimationFrame").mockImplementation((callback: FrameRequestCallback) => {
      const id = ++animationFrameIdCounter;
      animationFrameMap.set(id, callback);
      return id;
    });
    cancelAnimationFrameSpy = jest.spyOn(window, "cancelAnimationFrame").mockImplementation((id: number) => {
      animationFrameMap.delete(id);
    });

    frameLoopManager = new FrameLoopManager();
  });

  afterEach(() => {
    frameLoopManager.stop(); // Ensure any running loops are stopped
    requestAnimationFrameSpy.mockRestore();
    cancelAnimationFrameSpy.mockRestore();
  });

  // Helper to simulate a single animation frame
  const simulateAnimationFrame = (timestamp: number = 0) => {
    // Get all current callbacks and clear the map for the next frame
    const callbacksToExecute = Array.from(animationFrameMap.values());
    animationFrameMap.clear(); // Clear all pending frames for this "tick"

    callbacksToExecute.forEach((callback) => callback(timestamp));
  };

  it("should be defined", () => {
    expect(frameLoopManager).toBeDefined();
  });

  it("should have start and stop methods", () => {
    expect(typeof frameLoopManager.start).toBe("function");
    expect(typeof frameLoopManager.stop).toBe("function");
  });

  it("should call a registered callback when started", () => {
    const mockCallback = jest.fn();
    frameLoopManager.addRenderCallback(mockCallback);
    frameLoopManager.start();

    expect(requestAnimationFrameSpy).toHaveBeenCalledTimes(1); // Initial call
    simulateAnimationFrame(16); // Simulate one frame

    expect(mockCallback).toHaveBeenCalledTimes(1);
    expect(mockCallback).toHaveBeenCalledWith(expect.any(Number)); // Check if called with deltaTime
  });

  it("should not call callback after stop", () => {
    const mockCallback = jest.fn();
    frameLoopManager.addRenderCallback(mockCallback);
    frameLoopManager.start();
    simulateAnimationFrame(16); // First frame
    expect(mockCallback).toHaveBeenCalledTimes(1);

    frameLoopManager.stop();
    simulateAnimationFrame(32); // Second frame, after stop

    expect(mockCallback).toHaveBeenCalledTimes(1); // Should not be called again
    expect(cancelAnimationFrameSpy).toHaveBeenCalledTimes(1);
  });

  it("should remove a registered callback", () => {
    const mockCallback1 = jest.fn();
    const mockCallback2 = jest.fn();
    frameLoopManager.addRenderCallback(mockCallback1);
    frameLoopManager.addRenderCallback(mockCallback2);
    frameLoopManager.start();
    simulateAnimationFrame(16);
    expect(mockCallback1).toHaveBeenCalledTimes(1);
    expect(mockCallback2).toHaveBeenCalledTimes(1);

    frameLoopManager.removeRenderCallback(mockCallback1);
    simulateAnimationFrame(32);
    expect(mockCallback1).toHaveBeenCalledTimes(1); // Should not be called again
    expect(mockCallback2).toHaveBeenCalledTimes(2); // Should still be called
  });
});
