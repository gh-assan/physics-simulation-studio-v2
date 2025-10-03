import { SolarSystemPlugin } from "../index";
import { SolarSystemSceneBuilder } from "../SolarSystemSceneBuilder";

// Mock dependencies
const mockBag = {
  scheduler: {
    register: jest.fn(),
  },
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
  },
  renderingHost: {
    getScene: jest.fn(() => ({
      add: jest.fn(),
      remove: jest.fn(),
      children: [],
    })),
  },
  controlPanelProviders: [],
};

describe("SolarSystemSceneBuilder", () => {
  let plugin: SolarSystemPlugin;
  let sceneBuilder: SolarSystemSceneBuilder | undefined;

  beforeEach(() => {
    plugin = new SolarSystemPlugin();
    plugin.registerWithServices(mockBag as any);
    sceneBuilder = plugin.getSceneBuilder();
  });

  it("should be available from plugin", () => {
    expect(sceneBuilder).toBeDefined();
    expect(sceneBuilder).toBeInstanceOf(SolarSystemSceneBuilder);
  });

  it("should support solar system scenes", () => {
    expect(sceneBuilder?.canBuildScene("solar-system")).toBe(true);
    expect(sceneBuilder?.canBuildScene("solar-system-default")).toBe(true);
    expect(sceneBuilder?.canBuildScene("tower")).toBe(false);
  });

  it("should build solar system scene successfully", async () => {
    const result = await sceneBuilder?.buildScene("solar-system", {});

    expect(result?.success).toBe(true);
    expect(result?.entityCount).toBeGreaterThan(0);
    expect(result?.message).toContain("Solar system simulation initialized");
  });

  it("should activate plugin when building scene", async () => {
    const setActiveSpy = jest.spyOn(plugin, "setActive");

    await sceneBuilder?.buildScene("solar-system", {});

    expect(setActiveSpy).toHaveBeenCalledWith(true);
  });

  it("should return error for unsupported scenes", async () => {
    const result = await sceneBuilder?.buildScene("unsupported-scene", {});

    expect(result?.success).toBe(false);
    expect(result?.entityCount).toBe(0);
    expect(result?.message).toBe("Unsupported scene");
  });
});
