import { PropertyInspectorSystem } from '../../src/core/PropertyInspectorSystem';
import { IUIManager } from '../../src/interfaces/IUIManager';
import { IParameterSchema } from '../../src/interfaces/IParameterSchema';
import { Entity } from '../../src/core/Entity';
import { Component } from '../../src/core/Component';
import { Pane } from 'tweakpane';

// Mock Tweakpane
jest.mock('tweakpane', () => ({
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
    testNumber: { type: 'number', label: 'Test Number', default: 0 },
    testBoolean: { type: 'boolean', label: 'Test Boolean', default: true },
  };
  testNumber = 0;
  testBoolean = true;
}

describe('PropertyInspectorSystem', () => {
  let mockUIManager: IUIManager;
  let propertyInspectorSystem: PropertyInspectorSystem;
  let mockPane: Pane;

  beforeEach(() => {
    mockPane = new Pane();
    mockUIManager = {
      getPane: jest.fn(() => mockPane),
    };
    propertyInspectorSystem = new PropertyInspectorSystem(mockUIManager);
  });

  it('should be initialized', () => {
    expect(propertyInspectorSystem).toBeDefined();
  });

  it('should generate UI controls based on entity schema', () => {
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
    expect(mockFolder.addBinding).toHaveBeenCalledWith(component, 'testNumber', expect.any(Object));
    expect(mockFolder.addBinding).toHaveBeenCalledWith(component, 'testBoolean', expect.any(Object));
  });
});
