import { GraphicsManager } from "@core/GraphicsManager"; // Import the actual GraphicsManager
import { VisibilityOrchestrator } from "@core/VisibilityOrchestrator";
import { IUIManager } from "@interfaces/IUIManager";
import { Pane } from "tweakpane";

// Mock Tweakpane
jest.mock("tweakpane", () => ({
  Pane: jest.fn(() => ({
    hidden: false, // The 'hidden' property is required to test visibility state changes in the VisibilityOrchestrator
  })),
}));

describe("VisibilityOrchestrator", () => {
  let graphicsManager: GraphicsManager; // Use the actual GraphicsManager
  let mockUIManager: IUIManager;
  let visibilityOrchestrator: VisibilityOrchestrator;
  let mockPane: Pane; // Reference to the mocked Pane instance

  beforeEach(() => {
    graphicsManager = new GraphicsManager(); // Instantiate the mocked GraphicsManager
    mockPane = new Pane(); // Create a new mocked Pane instance
    mockUIManager = {
      getPane: jest.fn(() => mockPane), // Return the mocked Pane instance
      setupPluginSelection: jest.fn(),
      setupApplicationSettings: jest.fn(),
      setupSimulationControls: jest.fn(),
      setupPhysicsSettings: jest.fn(),
      setupDemoScenes: jest.fn(),
    };
    visibilityOrchestrator = new VisibilityOrchestrator(
      graphicsManager,
      mockUIManager,
    );
  });

  it("should be initialized", () => {
    expect(visibilityOrchestrator).toBeDefined();
  });

  it("should show and hide 3D objects", () => {
    const mockObject = { visible: true }; // Mock the object with a visible property
    (graphicsManager.getScene() as any).getObjectByName.mockReturnValue(
      mockObject,
    ); // Mock getObjectByName to return our mock object

    visibilityOrchestrator.hide("testObject");
    expect(
      (graphicsManager.getScene() as any).getObjectByName,
    ).toHaveBeenCalledWith("testObject");
    expect(mockObject.visible).toBe(false);

    visibilityOrchestrator.show("testObject");
    expect(
      (graphicsManager.getScene() as any).getObjectByName,
    ).toHaveBeenCalledWith("testObject");
    expect(mockObject.visible).toBe(true);
  });

  it("should show and hide UI panels", () => {
    // Assuming 'main-ui' is the identifier for the main Tweakpane panel
    visibilityOrchestrator.hide("main-ui");
    expect(mockPane.hidden).toBe(true);

    visibilityOrchestrator.show("main-ui");
    expect(mockPane.hidden).toBe(false);
  });
});
