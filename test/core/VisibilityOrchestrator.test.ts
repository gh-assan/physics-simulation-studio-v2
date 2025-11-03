import { VisibilityOrchestrator } from "@core/VisibilityOrchestrator";
import { IUIManager } from "@interfaces/IUIManager";
import type { RenderingContext } from "@rendering/RenderingContext";
import * as THREE from "three";
import { Pane } from "tweakpane";

// Mock Tweakpane
jest.mock("tweakpane", () => ({
  Pane: jest.fn(() => ({
    hidden: false,
  })),
}));

describe("VisibilityOrchestrator", () => {
  let mockRenderingContext: RenderingContext;
  let mockUIManager: IUIManager;
  let visibilityOrchestrator: VisibilityOrchestrator;
  let mockPane: Pane;
  let mockScene: THREE.Scene;

  beforeEach(() => {
    mockScene = new THREE.Scene();
    mockScene.getObjectByName = jest.fn();

    mockRenderingContext = {
      scene: mockScene,
    } as unknown as RenderingContext;

    mockPane = new Pane();
    mockUIManager = {
      getPane: jest.fn(() => mockPane),
      setupPluginSelection: jest.fn(),
      setupApplicationSettings: jest.fn(),
      setupSimulationControls: jest.fn(),
      setupPhysicsSettings: jest.fn(),
    };

    visibilityOrchestrator = new VisibilityOrchestrator(mockRenderingContext, mockUIManager);
  });

  it("should be initialized", () => {
    expect(visibilityOrchestrator).toBeDefined();
  });

  it("should show and hide 3D objects", () => {
    const mockObject = { visible: true };
    (mockScene.getObjectByName as jest.Mock).mockReturnValue(mockObject);

    visibilityOrchestrator.hide("testObject");
    expect(mockScene.getObjectByName).toHaveBeenCalledWith("testObject");
    expect(mockObject.visible).toBe(false);

    visibilityOrchestrator.show("testObject");
    expect(mockScene.getObjectByName).toHaveBeenCalledWith("testObject");
    expect(mockObject.visible).toBe(true);
  });

  it("should show and hide UI panels", () => {
    visibilityOrchestrator.hide("main-ui");
    expect(mockPane.hidden).toBe(true);

    visibilityOrchestrator.show("main-ui");
    expect(mockPane.hidden).toBe(false);
  });
});
