import { RigidBodyRenderer } from '../../../src/plugins/rigid-body/RigidBodyRenderer';
import { GraphicsManager } from '../../../src/core/GraphicsManager';
import { World as ECSWorld } from '../../../src/core/World';
import { Entity } from '../../../src/core/Entity';
import { Position } from '../../../src/plugins/rigid-body/components/Position';
import { Rotation } from '../../../src/plugins/rigid-body/components/Rotation';
import * as THREE from 'three';
import { World as RapierWorld } from '@dimforge/rapier3d-compat';

// Mock the GraphicsManager and World classes
jest.mock('../../../src/core/GraphicsManager');
jest.mock('../../../src/core/World');

describe('RigidBodyRenderer', () => {
  let graphicsManager: jest.Mocked<GraphicsManager>;
  let world: jest.Mocked<ECSWorld>;
  let rigidBodyRenderer: RigidBodyRenderer;
  let mockRapierWorld: jest.Mocked<RapierWorld>;
  let mockThreeScene: jest.Mocked<THREE.Scene>;

  beforeEach(() => {
    jest.clearAllMocks();

    graphicsManager = new GraphicsManager() as jest.Mocked<GraphicsManager>;
    graphicsManager.addMesh.mockClear(); // Clear mock calls from constructor
    graphicsManager.removeMesh = jest.fn();
    graphicsManager.updateMesh = jest.fn();
    graphicsManager.getScene = jest.fn();
    graphicsManager.getCamera = jest.fn();
    graphicsManager.getRenderer = jest.fn();
    graphicsManager.start = jest.fn();
    graphicsManager.stop = jest.fn();

    world = new ECSWorld() as jest.Mocked<ECSWorld>;
    world.getEntities.mockReturnValue([]);

    mockRapierWorld = {} as jest.Mocked<RapierWorld>; // Mock Rapier World
    mockThreeScene = {} as jest.Mocked<THREE.Scene>; // Mock Three.js Scene

    rigidBodyRenderer = new RigidBodyRenderer(graphicsManager, world);
  });

  it('should add a mesh for each entity with Position and Rotation components when update is called', () => {
    const entity1 = new Entity();
    entity1.addComponent(new Position(1, 2, 3));
    entity1.addComponent(new Rotation(0, 0, 0, 1));

    const entity2 = new Entity();
    entity2.addComponent(new Position(4, 5, 6));
    entity2.addComponent(new Rotation(0, 0, 0, 1));

    world.getEntities.mockReturnValue([entity1, entity2]);

    rigidBodyRenderer.update(mockRapierWorld, mockThreeScene, 16);

    expect(graphicsManager.addMesh).toHaveBeenCalledTimes(2);
    expect(graphicsManager.addMesh).toHaveBeenCalledWith(
      entity1.id,
      { x: 1, y: 2, z: 3 },
      { x: 0, y: 0, z: 0, w: 1 },
      'cube',
    );
    expect(graphicsManager.addMesh).toHaveBeenCalledWith(
      entity2.id,
      { x: 4, y: 5, z: 6 },
      { x: 0, y: 0, z: 0, w: 1 },
      'cube',
    );
  });

  it('should remove meshes when clear is called', () => {
    const entity1 = new Entity();
    entity1.addComponent(new Position(1, 2, 3));
    entity1.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([entity1]);

    rigidBodyRenderer.update(mockRapierWorld, mockThreeScene, 16); // Add the mesh first
    expect(graphicsManager.addMesh).toHaveBeenCalledTimes(1);

    rigidBodyRenderer.clear();
    expect(graphicsManager.removeMesh).toHaveBeenCalledTimes(1);
    expect(graphicsManager.removeMesh).toHaveBeenCalledWith(entity1.id);
  });

  it('should call clear when dispose is called', () => {
    const clearSpy = jest.spyOn(rigidBodyRenderer, 'clear');
    rigidBodyRenderer.dispose();
    expect(clearSpy).toHaveBeenCalledTimes(1);
  });
});
