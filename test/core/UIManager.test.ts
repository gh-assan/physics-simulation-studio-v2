import { UIManager } from "@core/UIManager";
import { IUIManager } from "@interfaces/IUIManager";

jest.mock("tweakpane", () => ({
  Pane: jest.fn(() => ({
    addFolder: jest.fn(() => ({
      addBinding: jest.fn(() => ({
        on: jest.fn(),
      })),
      addBlade: jest.fn(),
    })),
    addBinding: jest.fn(() => ({
      on: jest.fn(),
    })),
    addBlade: jest.fn(),
  })),
}));

describe("UIManager", () => {
  let uiManager: IUIManager;

  beforeEach(() => {
    uiManager = new UIManager();
  });

  it("should be initialized", () => {
    expect(uiManager).toBeDefined();
  });

  it("should setup plugin selection dropdown", () => {
    const mockPlugins = [{ getName: () => "Plugin 1" }, { getName: () => "Plugin 2" }];

    // Test that setupPluginSelection method exists
    expect(typeof uiManager.setupPluginSelection).toBe("function");

    // Should not throw when setting up plugin selection
    expect(() => uiManager.setupPluginSelection(mockPlugins, jest.fn())).not.toThrow();
  });
});
