import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { getLogger } from "@core/SharedLogger";
import { DeveloperStatsProvider } from "@studio/providers/DeveloperStatsProvider";

describe("DeveloperStatsProvider", () => {
  let provider: DeveloperStatsProvider;
  let mockStudio: any;

  beforeEach(() => {
    mockStudio = {
      eventBus: new ApplicationEventBus(),
      world: { getEntities: jest.fn(() => []) },
      enablePerformanceStatsPanel: jest.fn(() => ({ dispose: jest.fn() })),
      logger: getLogger(),
    };

    provider = new DeveloperStatsProvider(mockStudio);
  });

  test("should have correct provider ID and collapsed state", () => {
    expect(provider.providerId).toBe("developer-stats");

    const groups = provider.getParameterGroups();
    expect(groups[0].collapsed).toBe(true);
    expect(groups[0].schema).toHaveLength(3);
  });

  test("should return default parameters", () => {
    const params = provider.getCurrentParameters();
    expect(params["dev-stats"]).toEqual({
      showFPS: false,
      showRuntimeStats: false,
      showDebugOverlays: false,
    });
  });

  test("should enable FPS panel", () => {
    provider.updateParameter("dev-stats", "showFPS", true);
    expect(mockStudio.enablePerformanceStatsPanel).toHaveBeenCalled();
  });

  test("should publish debug event", () => {
    const spy = jest.spyOn(mockStudio.eventBus, "publish");
    provider.updateParameter("dev-stats", "showDebugOverlays", true);
    expect(spy).toHaveBeenCalledWith("debug-overlay-toggle", { enabled: true });
  });

  test("should ignore unknown parameters", () => {
    provider.updateParameter("unknown", "param", true);
    expect(mockStudio.enablePerformanceStatsPanel).not.toHaveBeenCalled();
  });
});
