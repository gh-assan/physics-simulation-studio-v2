// Mock OrbitControls (ESM) before importing the class to avoid Jest ESM parse issues
jest.mock("three/examples/jsm/controls/OrbitControls", () => ({
  OrbitControls: jest.fn().mockImplementation(() => ({
    update: jest.fn(),
    dispose: jest.fn(),
  })),
}));

// Import directly via relative path avoiding path alias to bypass global mock in setup
import { GraphicsManager } from "@core/GraphicsManager";

// Minimal DOM mocks for three.js
beforeAll(() => {
  (global as any).window = { innerWidth: 800, innerHeight: 600 };
  (global as any).document = {
    getElementById: () =>
      ({ innerHTML: "", appendChild: (node: any) => node }) as any,
    body: { appendChild: (node: any) => node } as any,
  };
  (global as any).requestAnimationFrame = (cb: any) =>
    setTimeout(() => cb(), 0);
  (global as any).cancelAnimationFrame = (id: any) => clearTimeout(id);
});

describe("GraphicsManager static object removal & physics object creation", () => {
  it("starts WITHOUT legacy test objects and allows physics object creation", () => {
    const gm = new GraphicsManager();
    // If the test setup mock intercepted, it won't have getMesh; force failure signaling we need real impl
    if (!(gm as any).getMesh) {
      // Provide clearer failure for current red phase
      throw new Error(
        "Real GraphicsManager implementation not loaded (getMesh missing).",
      );
    }

    // We now expect no legacy objects present from the start (desired state after refactor)
    expect((gm as any).getMesh("test-cube")).toBeUndefined();
    expect((gm as any).getMesh("test-sphere")).toBeUndefined();

    // Create a physics object instead
    const phys = (gm as any).createPhysicsObject(
      "phys-1",
      "cube",
      { x: 1, y: 2, z: 3 },
      { width: 0.5, height: 0.5, depth: 0.5 },
    );
    expect(phys).toBeDefined();
    expect((gm as any).getMesh("phys-1")).toBe(phys);
  });
});
