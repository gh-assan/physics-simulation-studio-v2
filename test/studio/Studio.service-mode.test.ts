import { GraphicsManager } from "@core/GraphicsManager";
import { Studio } from "@studio/Studio";

// Mock the core modules to avoid initialization issues in tests
jest.mock("@core/GraphicsManager");

describe("Studio Service Mode Integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("uses service mode by default (createGraphicsManagerWithServices)", () => {
    new Studio();

    // Verify GraphicsManager was instantiated
    expect(GraphicsManager).toHaveBeenCalled();

    // In service mode, GraphicsManager should receive a RenderingContext
    const constructorCalls = (GraphicsManager as jest.MockedClass<typeof GraphicsManager>).mock.calls;
    expect(constructorCalls.length).toBeGreaterThan(0);

    // First call should have an options object with renderingContext
    const firstCallArgs = constructorCalls[0];

    // If no argument, it's legacy mode (should fail)
    // If argument exists, it should have renderingContext property
    if (firstCallArgs.length > 0 && firstCallArgs[0]) {
      expect(firstCallArgs[0]).toHaveProperty("renderingContext");
    } else {
      // No argument means legacy mode - should fail this test
      throw new Error("GraphicsManager was created in legacy mode (no RenderingContext). Expected service mode.");
    }
  });

  it("allows custom GraphicsManager injection (backward compatibility)", () => {
    const customGraphics = new GraphicsManager(); // Legacy mode is fine for custom injection
    const studio = new Studio(undefined, undefined, customGraphics);

    expect(studio.graphics).toBe(customGraphics);
  });

  it("studio graphics should have a logger when using default constructor", () => {
    const studio = new Studio();

    // Studio should have logger
    expect(studio.logger).toBeDefined();

    // In service mode, the RenderingContext requires a logger
    // This is an indirect test that service mode is active
    const constructorCalls = (GraphicsManager as jest.MockedClass<typeof GraphicsManager>).mock.calls;
    const firstCallArgs = constructorCalls[0];

    if (firstCallArgs.length > 0 && firstCallArgs[0]?.renderingContext) {
      // Success - service mode detected
      expect(studio.graphics).toBeDefined();
    } else {
      throw new Error("Expected service mode with RenderingContext");
    }
  });
});
