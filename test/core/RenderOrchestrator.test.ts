import { RenderOrchestrator } from '@core/RenderOrchestrator';
import { IGraphicsManager } from '../../src/interfaces/IGraphicsManager';
import { IRenderer } from '../../src/interfaces/IRenderer';
import * as THREE from 'three';
import { World } from '@dimforge/rapier3d-compat'; // Import World

// Mock Rapier's World for testing purposes
jest.mock('@dimforge/rapier3d-compat', () => ({
  World: jest.fn(() => ({
    step: jest.fn(),
  })),
}));

describe('RenderOrchestrator', () => {
  let mockGraphicsManager: IGraphicsManager;
  let renderOrchestrator: RenderOrchestrator;
  let mockPhysicsWorld: World; // Mock physics world
  let mockScene: THREE.Scene; // Declare mockScene here

  beforeEach(() => {
    mockScene = new THREE.Scene(); // Initialize mockScene before each test
    mockGraphicsManager = {
      getScene: jest.fn(() => mockScene), // Return the same mockScene
      getCamera: jest.fn(() => new THREE.PerspectiveCamera()),
      getRenderer: jest.fn(() => ({
        setSize: jest.fn(),
        domElement: document.createElement('div'),
        render: jest.fn(), // Mock the render method
      }) as unknown as THREE.WebGLRenderer),
      getCameraControls: jest.fn(() => ({
        enableDamping: true,
        dampingFactor: 0.05,
        update: jest.fn(),
        dispose: jest.fn(),
      }) as any),
      start: jest.fn(),
      stop: jest.fn(),
      addMesh: jest.fn(), // Added missing method
      removeMesh: jest.fn(), // Added missing method
      updateMesh: jest.fn(), // Added missing method
    };
    renderOrchestrator = new RenderOrchestrator(mockGraphicsManager);
    mockPhysicsWorld = new World({ x: 0, y: 0, z: 0 }); // Initialize mock physics world
  });

  it('should be initialized', () => {
    expect(renderOrchestrator).toBeDefined();
  });

  it('should register and unregister renderers', () => {
    const mockRenderer: IRenderer = {
      update: jest.fn(),
      clear: jest.fn(),
      dispose: jest.fn(),
    };
    renderOrchestrator.registerRenderer(mockRenderer);
    renderOrchestrator.update(mockPhysicsWorld, 0);
    expect(mockRenderer.update).toHaveBeenCalledWith(mockPhysicsWorld, mockScene, 0); // Use mockScene here

    renderOrchestrator.unregisterRenderer(mockRenderer);
    (mockRenderer.update as jest.Mock).mockClear();
    renderOrchestrator.update(mockPhysicsWorld, 0);
    expect(mockRenderer.update).not.toHaveBeenCalled();
  });

  it('should call update on all registered renderers', () => {
    const mockRenderer1: IRenderer = {
      update: jest.fn(),
      clear: jest.fn(),
      dispose: jest.fn(),
    };
    const mockRenderer2: IRenderer = {
      update: jest.fn(),
      clear: jest.fn(),
      dispose: jest.fn(),
    };

    renderOrchestrator.registerRenderer(mockRenderer1);
    renderOrchestrator.registerRenderer(mockRenderer2);

    const deltaTime = 0.1;
    renderOrchestrator.update(mockPhysicsWorld, deltaTime);

    expect(mockRenderer1.update).toHaveBeenCalledWith(mockPhysicsWorld, mockScene, deltaTime); // Use mockScene here
    expect(mockRenderer2.update).toHaveBeenCalledWith(mockPhysicsWorld, mockScene, deltaTime); // Use mockScene here
  });
});
