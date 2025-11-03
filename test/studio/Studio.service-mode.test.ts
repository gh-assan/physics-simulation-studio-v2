import { createRenderingContext } from "@rendering/createRenderingContext";
import { Studio } from "@studio/Studio";

// Mock createRenderingContext to verify it's being used
jest.mock("@rendering/createRenderingContext");

describe("Studio Rendering Context Integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (createRenderingContext as jest.Mock).mockReturnValue({
      scene: { add: jest.fn(), remove: jest.fn(), background: null },
      camera: {},
      renderer: { render: jest.fn() },
      effects: { update: jest.fn(), flashCollision: jest.fn() },
      selection: { select: jest.fn(), deselect: jest.fn() },
      registry: { get: jest.fn() },
      infrastructure: {},
    });
  });

  it("uses createRenderingContext by default", () => {
    new Studio();

    // Verify createRenderingContext was called
    expect(createRenderingContext).toHaveBeenCalled();

    // Verify it was called with logger and headless mode
    const callArgs = (createRenderingContext as jest.Mock).mock.calls[0][0];
    expect(callArgs).toHaveProperty("logger");
    expect(callArgs).toHaveProperty("headless");
  });

  it("allows custom RenderingContext injection", () => {
    const customRendering = {
      scene: { add: jest.fn() },
      camera: {},
      renderer: { render: jest.fn() },
      effects: { update: jest.fn() },
    } as any;

    const studio = new Studio(undefined, undefined, customRendering);

    expect(studio.rendering).toBe(customRendering);
    expect(createRenderingContext).not.toHaveBeenCalled();
  });

  it("studio has rendering context with required services", () => {
    const studio = new Studio();

    expect(studio.rendering).toBeDefined();
    expect(studio.rendering.scene).toBeDefined();
    expect(studio.rendering.camera).toBeDefined();
    expect(studio.rendering.effects).toBeDefined();
  });
});
