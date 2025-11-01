// Task 18 Step 3: RED test for scene builder resolution in PluginRegistry.
// This test asserts new behavior that does not yet exist.

import { PluginRegistry } from "@core/PluginRegistry";
import { World } from "@dimforge/rapier3d-compat";
import { ISceneBuilder, SceneType } from "@interfaces/ISceneBuilder";

// Minimal studio mock implementing subset used by PluginRegistry
const createStudioMock = () => ({
  logger: { warn: jest.fn(), info: jest.fn(), error: jest.fn() },
  eventBus: {},
  world: {},
  graphics: {
    getRenderingContext: jest.fn().mockReturnValue({
      registry: { create: jest.fn(), get: jest.fn() },
      geometry: { acquire: jest.fn() },
      materials: { create: jest.fn() },
    }),
  },
});

describe("PluginRegistry Scene Builder Resolution (Task 18 Step 3 RED)", () => {
  it("returns undefined when no scene builder registered", () => {
    const registry = new PluginRegistry(createStudioMock() as any, {} as World);
    // Method does not exist yet – expectation: accessing it yields undefined.
    // We'll call (registry as any).getActiveSceneBuilder once implemented.
    expect((registry as any).getActiveSceneBuilder?.()).toBeUndefined();
  });

  it("auto-selects first available scene builder after plugin registration", () => {
    const registry = new PluginRegistry(createStudioMock() as any, {} as World);

    const fakeBuilder: ISceneBuilder = {
      canBuildScene: (s) => s === SceneType.TOWER || s === "tower",
      buildScene: async () => ({ success: true, entityCount: 0 }),
    };

    const fakePlugin = {
      register: jest.fn(),
      getSceneBuilder: () => fakeBuilder,
    } as any;

    registry.registerPlugin(fakePlugin); // Behavior not yet supported

    // Expect future implemented behavior: registry can resolve the builder.
    const resolved = (registry as any).getActiveSceneBuilder?.();
    if ((registry as any).getActiveSceneBuilder) {
      expect(resolved).toBe(fakeBuilder);
    } else {
      // If method missing, force RED via failing assertion
      fail("getActiveSceneBuilder not yet implemented");
    }
  });
});
