import { UIManager } from "@core/UIManager";
import { DeveloperStatsProvider } from "@studio/providers/DeveloperStatsProvider";

// Mock tweakpane
const mockFolder = {
  addBinding: jest.fn(() => ({ on: jest.fn() })),
  addButton: jest.fn(() => ({ on: jest.fn() })),
};

const mockPane = {
  addFolder: jest.fn(() => mockFolder),
};

jest.mock("tweakpane", () => ({
  Pane: jest.fn(() => mockPane),
}));

describe("UIManager - Control Panel Collapsed State", () => {
  let uiManager: UIManager;
  let developerStatsProvider: DeveloperStatsProvider;

  beforeEach(() => {
    jest.clearAllMocks();

    const mockStudio = {
      eventBus: { publish: jest.fn(), subscribe: jest.fn(), unsubscribe: jest.fn() },
      world: { getEntities: jest.fn(() => []) },
      enablePerformanceStatsPanel: jest.fn(() => ({ dispose: jest.fn() })),
      logger: { info: jest.fn(), warn: jest.fn() },
    } as any;

    uiManager = new UIManager();
    developerStatsProvider = new DeveloperStatsProvider(mockStudio);
  });

  test("should pass collapsed state to folder creation", () => {
    uiManager.setupControlPanelsAggregated([developerStatsProvider]);

    expect(mockPane.addFolder).toHaveBeenCalledWith({
      title: "Developer Stats",
      expanded: false, // collapsed: true should result in expanded: false
    });
  });

  test("should default to expanded when collapsed is not specified", () => {
    // Create a provider without collapsed state
    const providerWithoutCollapsed = {
      providerId: "test-provider",
      getParameterGroups: () => [
        {
          id: "test-group",
          title: "Test Group",
          schema: [],
          actions: [],
          // no collapsed property
        },
      ],
      getCurrentParameters: () => ({ "test-group": {} }),
      updateParameter: jest.fn(),
    };

    uiManager.setupControlPanelsAggregated([providerWithoutCollapsed]);

    expect(mockPane.addFolder).toHaveBeenCalledWith({
      title: "Test Group",
      // no expanded property should be passed when collapsed is undefined
    });
  });

  test("should handle collapsed: false correctly", () => {
    const providerExpanded = {
      providerId: "expanded-provider",
      getParameterGroups: () => [
        {
          id: "expanded-group",
          title: "Expanded Group",
          schema: [],
          actions: [],
          collapsed: false,
        },
      ],
      getCurrentParameters: () => ({ "expanded-group": {} }),
      updateParameter: jest.fn(),
    };

    uiManager.setupControlPanelsAggregated([providerExpanded]);

    expect(mockPane.addFolder).toHaveBeenCalledWith({
      title: "Expanded Group",
      expanded: true, // collapsed: false should result in expanded: true
    });
  });
});
