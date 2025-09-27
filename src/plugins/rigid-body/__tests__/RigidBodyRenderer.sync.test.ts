import { Entity } from "@core/Entity";
import { GraphicsManager } from "@core/GraphicsManager";
import { World as ECSWorld } from "@core/World";
import { World as RapierWorld } from "@dimforge/rapier3d-compat";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { RigidBodyRenderer } from "@plugins/rigid-body/RigidBodyRenderer";
import * as THREE from "three";

jest.mock("@core/World");

/**
 * Sync test: ensures that after first frame adds meshes, subsequent frames
 * update transforms instead of re-adding meshes.
 */
describe("RigidBodyRenderer physics-graphics sync", () => {
  let graphicsManager: GraphicsManager;
  let world: jest.Mocked<ECSWorld>;
  let renderer: RigidBodyRenderer;
  let mockRapierWorld: jest.Mocked<RapierWorld>;
  let threeScene: THREE.Scene;
  let entity: Entity;

  beforeEach(() => {
    jest.clearAllMocks();
    graphicsManager = new GraphicsManager();
    // Wrap methods with spies
    graphicsManager.addMesh = jest.fn(
      graphicsManager.addMesh.bind(graphicsManager),
    ) as any;
    graphicsManager.updateMesh = jest.fn(
      graphicsManager.updateMesh.bind(graphicsManager),
    ) as any;

    world = new ECSWorld() as jest.Mocked<ECSWorld>;
    mockRapierWorld = {} as any;
    threeScene = new THREE.Scene();

    entity = new Entity();
    entity.addComponent(new Position(0, 0, 0));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([entity]);

    renderer = new RigidBodyRenderer(graphicsManager, world);
  });

  it("adds mesh once then updates transform without adding again", () => {
    // Frame 1
    renderer.update(mockRapierWorld, threeScene, 16);
    expect(graphicsManager.addMesh).toHaveBeenCalledTimes(1);
    // Implementation now may perform an immediate update; allow 0 or 1 update calls on first frame.
    const firstFrameUpdateCalls = (
      graphicsManager.updateMesh as unknown as jest.Mock
    ).mock.calls.length;
    expect([0, 1]).toContain(firstFrameUpdateCalls);

    // Mutate components to simulate physics step
    const pos = entity.getComponent(Position)!;
    pos.x = 1;
    pos.y = 2;
    pos.z = 3;
    const rot = entity.getComponent(Rotation)!;
    rot.x = 0.1;
    rot.y = 0.2;
    rot.z = 0.3;
    rot.w = 0.9;

    // Frame 2
    renderer.update(mockRapierWorld, threeScene, 16);
    // Should not add a new mesh (still exactly one add)
    expect(graphicsManager.addMesh).toHaveBeenCalledTimes(1);
    // Should have at least one cumulative update call now
    const totalUpdateCalls = (
      graphicsManager.updateMesh as unknown as jest.Mock
    ).mock.calls.length;
    expect(totalUpdateCalls).toBeGreaterThanOrEqual(1);
    expect(graphicsManager.updateMesh).toHaveBeenCalledWith(
      entity.id,
      { x: 1, y: 2, z: 3 },
      { x: 0.1, y: 0.2, z: 0.3, w: 0.9 },
    );
  });
});
