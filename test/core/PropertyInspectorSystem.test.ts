import { Component } from "@core/Component";
import { Entity } from "@core/Entity";
import { PropertyInspectorSystem } from "@core/PropertyInspectorSystem";
import { IParameterSchema } from "@interfaces/IParameterSchema";
import { IUIManager } from "@interfaces/IUIManager";
import { Pane } from "tweakpane";

// Mock Tweakpane
jest.mock("tweakpane", () => ({
  Pane: jest.fn(() => {
    const mockFolder = {
      addBinding: jest.fn(), // Mock addBinding on the folder
    };
    return {
      addFolder: jest.fn(() => mockFolder),
      addBinding: jest.fn(), // This one is for direct pane.addBinding, not used in this test
      dispose: jest.fn(),
    };
  }),
}));

// Define a mock component with a schema
class MockComponent extends Component {
  static schema: IParameterSchema = {
    testNumber: { type: "number", label: "Test Number", default: 0 },
    testBoolean: { type: "boolean", label: "Test Boolean", default: true },
  };
  testNumber = 0;
  testBoolean = true;
}

// Define another mock component with a schema
class AnotherMockComponent extends Component {
  static schema: IParameterSchema = {
    testString: { type: "string", label: "Test String", default: "hello" },
  };
  testString = "hello";
}

describe("PropertyInspectorSystem", () => {
  let mockUIManager: IUIManager;
  let propertyInspectorSystem: PropertyInspectorSystem;
  let mockPane: Pane;

  beforeEach(() => {
    mockPane = new Pane();
    mockUIManager = {
      getPane: jest.fn(() => mockPane),
      setupPluginSelection: jest.fn(),
      setupApplicationSettings: jest.fn(),
      setupSimulationControls: jest.fn(),
      setupPhysicsSettings: jest.fn(),
      setupDemoScenes: jest.fn(),
    };
    propertyInspectorSystem = new PropertyInspectorSystem(mockUIManager);
  });

  it("should be initialized", () => {
    expect(propertyInspectorSystem).toBeDefined();
  });

  it("should generate UI controls based on entity schema", () => {
    const entity = new Entity();
    const component = new MockComponent();
    entity.addComponent(component);

    // Simulate selecting this entity
    // In a real ECS, this would be handled by a system that identifies the selected entity
    // For this test, we'll directly call the execute method with a single entity
    propertyInspectorSystem.execute([entity], 0); // delta time is not relevant here

    // Expect addBinding to be called for each property in the schema
    // We need to access the mockFolder's addBinding
    const mockFolder = (mockPane.addFolder as jest.Mock).mock.results[0].value;
    expect(mockFolder.addBinding).toHaveBeenCalledWith(
      component,
      "testNumber",
      expect.any(Object),
    );
    expect(mockFolder.addBinding).toHaveBeenCalledWith(
      component,
      "testBoolean",
      expect.any(Object),
    );
  });

  it("should generate UI controls for multiple components on an entity", () => {
    const entity = new Entity();
    const component1 = new MockComponent();
    const component2 = new AnotherMockComponent();
    entity.addComponent(component1);
    entity.addComponent(component2);

    propertyInspectorSystem.execute([entity], 0);

    // Expect addBinding to be called for MockComponent's properties
    const mockFolder1 = (mockPane.addFolder as jest.Mock).mock.results[0].value;
    expect(mockFolder1.addBinding).toHaveBeenCalledWith(
      component1,
      "testNumber",
      expect.any(Object),
    );
    expect(mockFolder1.addBinding).toHaveBeenCalledWith(
      component1,
      "testBoolean",
      expect.any(Object),
    );

    // Expect addBinding to be called for AnotherMockComponent's properties
    const mockFolder2 = (mockPane.addFolder as jest.Mock).mock.results[1].value;
    expect(mockFolder2.addBinding).toHaveBeenCalledWith(
      component2,
      "testString",
      expect.any(Object),
    );
  });
});
