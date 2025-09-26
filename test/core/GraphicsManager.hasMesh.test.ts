/**
 * Test for GraphicsManager.hasMesh method
 *
 * This test validates the mesh existence checking functionality
 * that prevents duplicate mesh creation in Task 18.
 */

import { GraphicsManager } from '@core/GraphicsManager';

describe('GraphicsManager.hasMesh', () => {
  let graphicsManager: GraphicsManager;

  beforeEach(() => {
    // Mock DOM elements for GraphicsManager constructor
    const mockAppContainer = document.createElement('div');
    mockAppContainer.id = 'app';
    document.body.appendChild(mockAppContainer);

    graphicsManager = new GraphicsManager();

    // Clean up
    return () => {
      document.body.removeChild(mockAppContainer);
    };
  });

  it('should return false for non-existent mesh', () => {
    expect(graphicsManager.hasMesh('non-existent')).toBe(false);
  });

  it('should return true for existing mesh added with addMesh', () => {
    const position = { x: 0, y: 0, z: 0 };
    const rotation = { x: 0, y: 0, z: 0, w: 1 };

    graphicsManager.addMesh('test-mesh', position, rotation, 'cube');
    expect(graphicsManager.hasMesh('test-mesh')).toBe(true);
  });

  it('should return true for existing mesh created with createPhysicsObject', () => {
    const position = { x: 0, y: 0, z: 0 };
    const rotation = { x: 0, y: 0, z: 0, w: 1 };

    graphicsManager.createPhysicsObject('physics-mesh', 'cube', position, rotation);
    expect(graphicsManager.hasMesh('physics-mesh')).toBe(true);
  });

  it('should handle multiple meshes correctly', () => {
    const position = { x: 0, y: 0, z: 0 };
    const rotation = { x: 0, y: 0, z: 0, w: 1 };

    // Add multiple meshes
    graphicsManager.addMesh('mesh1', position, rotation, 'cube');
    graphicsManager.addMesh('mesh2', position, rotation, 'sphere');
    graphicsManager.addMesh('mesh3', position, rotation, 'cube');

    // Check all exist
    expect(graphicsManager.hasMesh('mesh1')).toBe(true);
    expect(graphicsManager.hasMesh('mesh2')).toBe(true);
    expect(graphicsManager.hasMesh('mesh3')).toBe(true);

    // Check non-existent
    expect(graphicsManager.hasMesh('mesh4')).toBe(false);
  });

  it('should return false after mesh is removed', () => {
    const position = { x: 0, y: 0, z: 0 };
    const rotation = { x: 0, y: 0, z: 0, w: 1 };

    graphicsManager.addMesh('temp-mesh', position, rotation, 'cube');
    expect(graphicsManager.hasMesh('temp-mesh')).toBe(true);

    graphicsManager.removeMesh('temp-mesh');
    expect(graphicsManager.hasMesh('temp-mesh')).toBe(false);
  });
});
