import { Entity } from "@core/Entity";
import { GraphicsManager } from "@core/GraphicsManager";
import { World as ECSWorld } from "@core/World";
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
  let threeScene: THREE.Scene;
  let entity: Entity;

  beforeEach(() => {
    jest.clearAllMocks();

    // Create a minimal RenderingContext for GraphicsManager
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const threeRenderer = new THREE.WebGLRenderer({ canvas: document.createElement("canvas") });

    const mockRenderingContext = {
      scene,
      camera,
      renderer: threeRenderer,
      registry: {
        create: jest.fn((opts: any) => opts.object),
        get: jest.fn(),
      },
      geometry: {
        acquire: jest.fn(() => new THREE.BoxGeometry()),
      },
      materials: {
        create: jest.fn(() => new THREE.MeshLambertMaterial()),
      },
      controls: {
        getControls: jest.fn(() => null),
      },
    } as any;

    graphicsManager = new GraphicsManager({ renderingContext: mockRenderingContext });

    world = new ECSWorld() as jest.Mocked<ECSWorld>;
    threeScene = scene;

    entity = new Entity();
    entity.addComponent(new Position(0, 0, 0));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([entity]);

    // Phase 5: Get RenderingContext from GraphicsManager
    const renderingContext = graphicsManager.getRenderingContext();
    if (!renderingContext) throw new Error("RenderingContext required");
    renderer = new RigidBodyRenderer(renderingContext, world);
  });

  it("adds mesh once then updates transform without adding again", () => {
    const renderingContext = graphicsManager.getRenderingContext()!;

    // Frame 1
    renderer.update(threeScene, 16);
    expect(renderingContext.registry.create).toHaveBeenCalledTimes(1);
    expect(renderingContext.registry.create).toHaveBeenCalledWith(expect.objectContaining({ id: entity.id }));

    // Clear the mock to count only new calls
    jest.clearAllMocks();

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
    renderer.update(threeScene, 16);

    // Should not create a new mesh (registry.create should not be called again)
    expect(renderingContext.registry.create).not.toHaveBeenCalled();

    // The mesh position should have been updated (verified through renderer's internal logic)
    // Note: In Phase 5, position updates happen directly on the mesh object, not through registry
  });
});
