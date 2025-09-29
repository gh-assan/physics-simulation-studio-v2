import { Entity } from "@core/Entity";
import { GraphicsManager } from "@core/GraphicsManager";
import { World as ECSWorld } from "@core/World";
import { World as RapierWorld } from "@dimforge/rapier3d-compat";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { Shape } from "@plugins/rigid-body/components/Shape";
import { RigidBodyRenderer } from "@plugins/rigid-body/RigidBodyRenderer";
import * as THREE from "three";

// Mock the World class (GraphicsManager is now globally mocked)
jest.mock("@core/World");

describe("RigidBodyRenderer", () => {
  let graphicsManager: GraphicsManager; // Use the actual GraphicsManager
  let world: jest.Mocked<ECSWorld>;
  let rigidBodyRenderer: RigidBodyRenderer;
  let mockRapierWorld: jest.Mocked<RapierWorld>;
  let mockThreeScene: jest.Mocked<THREE.Scene>;

  beforeEach(() => {
    jest.clearAllMocks();

    graphicsManager = new GraphicsManager(); // Instantiate the globally mocked GraphicsManager
    // Wrap relevant methods with spies if they exist on prototype
    graphicsManager.addMesh = jest.fn(
      graphicsManager.addMesh.bind(graphicsManager),
    ) as any;
    graphicsManager.removeMesh = jest.fn(
      graphicsManager.removeMesh.bind(graphicsManager),
    ) as any;
    graphicsManager.updateMesh = jest.fn(
      graphicsManager.updateMesh.bind(graphicsManager),
    ) as any;
    world = new ECSWorld() as jest.Mocked<ECSWorld>;
    world.getEntities.mockReturnValue([]);

    mockRapierWorld = {} as jest.Mocked<RapierWorld>; // Mock Rapier World
    mockThreeScene = {
      // Mock Three.js Scene with necessary methods
      add: jest.fn(),
      remove: jest.fn(),
      getObjectByName: jest.fn(),
    } as unknown as jest.Mocked<THREE.Scene>;

    rigidBodyRenderer = new RigidBodyRenderer(graphicsManager, world);
  });

  it("should add a mesh for each entity with Position and Rotation components when update is called", () => {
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
      "cube",
    );
    expect(graphicsManager.addMesh).toHaveBeenCalledWith(
      entity2.id,
      { x: 4, y: 5, z: 6 },
      { x: 0, y: 0, z: 0, w: 1 },
      "cube",
    );
  });

  it("adds a sphere mesh when entity has Shape.kind==='sphere' (Task23)", () => {
    const sphereEntity = new Entity();
    sphereEntity.addComponent(new Position(0, 1, 0));
    sphereEntity.addComponent(new Rotation(0, 0, 0, 1));
    sphereEntity.addComponent(new Shape("sphere", { radius: 0.5 }));

    world.getEntities.mockReturnValue([sphereEntity]);

    rigidBodyRenderer.update(mockRapierWorld, mockThreeScene, 16);

    expect(graphicsManager.addMesh).toHaveBeenCalledWith(
      sphereEntity.id,
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 0, w: 1 },
      "sphere",
    );
  });

  it("should remove meshes when clear is called", () => {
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

  it("should call clear when dispose is called", () => {
    const clearSpy = jest.spyOn(rigidBodyRenderer, "clear");
    rigidBodyRenderer.dispose();
    expect(clearSpy).toHaveBeenCalledTimes(1);
  });

  // Mixed shapes regression (merged from separate file to reduce duplication baseline growth)
  it("renders cube, sphere, cube geometries in order with one mesh per entity", () => {
    const cube1 = new Entity();
    cube1.addComponent(new Position(0, 0, 0));
    cube1.addComponent(new Rotation(0, 0, 0, 1));
    // implicit cube (no Shape component)

    const sphere = new Entity();
    sphere.addComponent(new Position(1, 0, 0));
    sphere.addComponent(new Rotation(0, 0, 0, 1));
    sphere.addComponent(new Shape("sphere", { radius: 0.5 }));

    const cube2 = new Entity();
    cube2.addComponent(new Position(2, 0, 0));
    cube2.addComponent(new Rotation(0, 0, 0, 1));

    world.getEntities.mockReturnValue([cube1, sphere, cube2]);

    rigidBodyRenderer.update(mockRapierWorld, mockThreeScene, 16);

    expect(graphicsManager.addMesh).toHaveBeenCalledTimes(3);
    const calls = (graphicsManager.addMesh as jest.Mock).mock.calls;
    expect(calls[0][0]).toBe(cube1.id);
    expect(calls[0][3]).toBe("cube");
    expect(calls[1][0]).toBe(sphere.id);
    expect(calls[1][3]).toBe("sphere");
    expect(calls[2][0]).toBe(cube2.id);
    expect(calls[2][3]).toBe("cube");

    // Second update should not create duplicates
    rigidBodyRenderer.update(mockRapierWorld, mockThreeScene, 16);
    expect(graphicsManager.addMesh).toHaveBeenCalledTimes(3);
    expect(
      (graphicsManager.updateMesh as jest.Mock).mock.calls.length,
    ).toBeGreaterThan(0);
  });
});
