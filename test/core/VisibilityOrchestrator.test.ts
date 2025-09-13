import { VisibilityOrchestrator } from '../../src/core/VisibilityOrchestrator';
import { IGraphicsManager } from '../../src/interfaces/IGraphicsManager';
import { IUIManager } from '../../src/interfaces/IUIManager';
import * as THREE from 'three';
import { Pane } from 'tweakpane';

// Mock Tweakpane
jest.mock('tweakpane', () => ({
  Pane: jest.fn(() => ({
    hidden: false, // The 'hidden' property is required to test visibility state changes in the VisibilityOrchestrator
  })),
}));

describe('VisibilityOrchestrator', () => {
  let mockGraphicsManager: IGraphicsManager;
  let mockUIManager: IUIManager;
  let visibilityOrchestrator: VisibilityOrchestrator;
  let mockScene: THREE.Scene;
  let mockPane: Pane; // Reference to the mocked Pane instance

  beforeEach(() => {
    mockScene = new THREE.Scene();
    mockPane = new Pane(); // Create a new mocked Pane instance
    mockGraphicsManager = {
      getScene: jest.fn(() => mockScene),
      getCamera: jest.fn(() => new THREE.PerspectiveCamera()),
      getRenderer: jest.fn(() => ({
        setSize: jest.fn(),
        domElement: document.createElement('div'),
        render: jest.fn(),
      }) as unknown as THREE.WebGLRenderer),
      start: jest.fn(),
      stop: jest.fn(),
      addMesh: jest.fn(), // Added missing method
      removeMesh: jest.fn(), // Added missing method
      updateMesh: jest.fn(), // Added missing method
    };
    mockUIManager = {
      getPane: jest.fn(() => mockPane), // Return the mocked Pane instance
    };
    visibilityOrchestrator = new VisibilityOrchestrator(mockGraphicsManager, mockUIManager);
  });

  it('should be initialized', () => {
    expect(visibilityOrchestrator).toBeDefined();
  });

  it('should show and hide 3D objects', () => {
    const object = new THREE.Mesh();
    object.name = 'testObject';
    mockScene.add(object);

    visibilityOrchestrator.hide('testObject');
    expect(object.visible).toBe(false);

    visibilityOrchestrator.show('testObject');
    expect(object.visible).toBe(true);
  });

  it('should show and hide UI panels', () => {
    // Assuming 'main-ui' is the identifier for the main Tweakpane panel
    visibilityOrchestrator.hide('main-ui');
    expect(mockPane.hidden).toBe(true);

    visibilityOrchestrator.show('main-ui');
    expect(mockPane.hidden).toBe(false);
  });
});
