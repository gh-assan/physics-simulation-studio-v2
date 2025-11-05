import { Entity } from "@core/Entity";
import { BaseRenderer } from "@core/plugin-helpers/renderers/BaseRenderer";
import { World } from "@core/World";
import type { RegistryHandle } from "@rendering/ObjectRegistryTypes";
import { RenderingContext } from "@rendering/RenderingContext";
import { BoxGeometry, Mesh, MeshBasicMaterial, Scene } from "@rendering/three";

// Simple Position component for testing
class Position {
  constructor(
    public x: number = 0,
    public y: number = 0,
    public z: number = 0
  ) {}
}

// Simple Renderable marker component
class Renderable {
  constructor(public visible: boolean = true) {}
}

// Concrete test renderer implementation
class TestRenderer extends BaseRenderer {
  createMeshCalls: Entity[] = [];
  updateMeshCalls: Array<{ entity: Entity; mesh: Mesh }> = [];
  beforeCreateCalls: Entity[] = [];
  afterCreateCalls: Array<{ entity: Entity; mesh: Mesh }> = [];
  removeMeshCalls: Array<{ entity: Entity | null; mesh: Mesh }> = [];

  // Expose protected properties for testing
  public getMeshMap() {
    return this.entityMeshMap;
  }

  public getHandleMap() {
    return this.entityHandleMap;
  }

  protected shouldRenderEntity(entity: Entity): boolean {
    return entity.hasComponent(Position) && entity.hasComponent(Renderable);
  }

  protected createMeshForEntity(entity: Entity): Mesh {
    this.createMeshCalls.push(entity);
    const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
    (mesh as any).userData = { entityId: entity.id }; // Track entity
    return mesh;
  }

  protected updateMesh(entity: Entity, mesh: Mesh): void {
    this.updateMeshCalls.push({ entity, mesh });
    // Sync position
    const pos = entity.getComponent(Position)!;
    mesh.position.set(pos.x, pos.y, pos.z);
  }

  protected onBeforeCreateMesh(entity: Entity): void {
    this.beforeCreateCalls.push(entity);
  }

  protected onAfterCreateMesh(entity: Entity, mesh: Mesh, scene: Scene): void {
    this.afterCreateCalls.push({ entity, mesh });
    super.onAfterCreateMesh(entity, mesh, scene);
  }

  protected onRemoveMesh(entity: Entity | null, mesh: Mesh, scene: Scene): void {
    this.removeMeshCalls.push({ entity, mesh });
    super.onRemoveMesh(entity, mesh, scene);
  }
}

describe("BaseRenderer", () => {
  let world: World;
  let scene: Scene;
  let ctx: RenderingContext;
  let renderer: TestRenderer;

  beforeEach(() => {
    world = new World();
    scene = new Scene();

    // Mock RenderingContext
    ctx = {
      scene,
      registry: {
        create: jest.fn(
          (entry: any) =>
            ({
              dispose: jest.fn(),
              id: entry.id,
              update: jest.fn(),
              setVisibility: jest.fn(),
              addTag: jest.fn(),
              removeTag: jest.fn(),
            }) as unknown as RegistryHandle
        ),
        get: jest.fn(),
        has: jest.fn(),
        remove: jest.fn(),
      },
      geometry: {} as any,
      materials: {} as any,
    } as any;

    renderer = new TestRenderer(ctx, world);
  });

  describe("Lifecycle: Create", () => {
    it("creates mesh for renderable entity", () => {
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16);

      expect(renderer.createMeshCalls).toHaveLength(1);
      expect(renderer.createMeshCalls[0]).toBe(entity);
    });

    it("skips entities without required components", () => {
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3)); // Missing Renderable
      world.addEntity(entity);

      renderer.update(scene, 16);

      expect(renderer.createMeshCalls).toHaveLength(0);
    });

    it("calls onBeforeCreateMesh hook", () => {
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16);

      expect(renderer.beforeCreateCalls).toHaveLength(1);
      expect(renderer.beforeCreateCalls[0]).toBe(entity);
    });

    it("calls onAfterCreateMesh hook", () => {
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16);

      expect(renderer.afterCreateCalls).toHaveLength(1);
      expect(renderer.afterCreateCalls[0].entity).toBe(entity);
      // Mesh exists and is an object with position property
      expect(renderer.afterCreateCalls[0].mesh).toBeDefined();
      expect(renderer.afterCreateCalls[0].mesh.position).toBeDefined();
    });
  });

  describe("Lifecycle: Update", () => {
    it("updates existing mesh", () => {
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16); // First update creates
      renderer.update(scene, 16); // Second update should update

      expect(renderer.updateMeshCalls).toHaveLength(2); // Update called on both
      expect(renderer.createMeshCalls).toHaveLength(1); // Only created once
    });

    it("syncs position to mesh", () => {
      const entity = new Entity();
      const pos = new Position(5, 10, 15);
      entity.addComponent(pos);
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16);

      const mesh = renderer.getMeshMap().get(entity.id)!;
      expect(mesh.position.x).toBe(5);
      expect(mesh.position.y).toBe(10);
      expect(mesh.position.z).toBe(15);
    });
  });

  describe("Lifecycle: Destroy", () => {
    it("removes mesh when entity removed", () => {
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16);
      expect(renderer.getMeshMap().size).toBe(1);

      world.removeEntity(entity.id);
      renderer.update(scene, 16);

      expect(renderer.getMeshMap().size).toBe(0);
    });

    it("removes mesh when entity loses required component", () => {
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      const renderable = new Renderable();
      entity.addComponent(renderable);
      world.addEntity(entity);

      renderer.update(scene, 16);
      expect(renderer.getMeshMap().size).toBe(1);

      entity.removeComponent(Renderable);
      renderer.update(scene, 16);

      expect(renderer.getMeshMap().size).toBe(0);
    });

    it("calls onRemoveMesh hook", () => {
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16);
      const mesh = renderer.getMeshMap().get(entity.id)!;

      world.removeEntity(entity.id);
      renderer.update(scene, 16);

      expect(renderer.removeMeshCalls).toHaveLength(1);
      expect(renderer.removeMeshCalls[0].mesh).toBe(mesh);
    });
  });

  describe("Registry Integration", () => {
    it("registers mesh with ObjectRegistry", () => {
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16);

      expect(ctx.registry.create).toHaveBeenCalledTimes(1);
      const mesh = renderer.getMeshMap().get(entity.id)!;
      expect(ctx.registry.create).toHaveBeenCalledWith({
        id: entity.id,
        object: mesh,
      });
    });

    it("stores registry handle", () => {
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16);

      expect(renderer.getHandleMap().has(entity.id)).toBe(true);
    });

    it("removes from registry on entity removal", () => {
      const mockHandle = {
        dispose: jest.fn(),
        id: "test",
        update: jest.fn(),
        setVisibility: jest.fn(),
        addTag: jest.fn(),
        removeTag: jest.fn(),
      } as unknown as RegistryHandle;
      (ctx.registry.create as jest.Mock).mockReturnValue(mockHandle);

      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16);
      world.removeEntity(entity.id);
      renderer.update(scene, 16);

      expect(ctx.registry.remove).toHaveBeenCalledWith(entity.id);
    });
  });

  describe("clear()", () => {
    it("removes all meshes", () => {
      const entity1 = new Entity();
      entity1.addComponent(new Position(1, 0, 0));
      entity1.addComponent(new Renderable());

      const entity2 = new Entity();
      entity2.addComponent(new Position(2, 0, 0));
      entity2.addComponent(new Renderable());

      world.addEntity(entity1);
      world.addEntity(entity2);

      renderer.update(scene, 16);
      expect(renderer.getMeshMap().size).toBe(2);

      renderer.clear();

      expect(renderer.getMeshMap().size).toBe(0);
      expect(renderer.getHandleMap().size).toBe(0);
      // clear() does fast cleanup without calling hooks (performance)
    });

    it("disposes all registry handles", () => {
      const mockHandle = {
        dispose: jest.fn(),
        id: "test",
        update: jest.fn(),
        setVisibility: jest.fn(),
        addTag: jest.fn(),
        removeTag: jest.fn(),
      } as unknown as RegistryHandle;
      (ctx.registry.create as jest.Mock).mockReturnValue(mockHandle);

      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16);
      renderer.clear();

      expect(mockHandle.dispose).toHaveBeenCalled();
    });
  });

  describe("dispose()", () => {
    it("clears all meshes", () => {
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16);
      renderer.dispose();

      expect(renderer.getMeshMap().size).toBe(0);
    });
  });

  describe("Edge Cases", () => {
    it("handles multiple entities", () => {
      const entities: Entity[] = [];
      for (let i = 0; i < 5; i++) {
        const entity = new Entity();
        entity.addComponent(new Position(i, i, i));
        entity.addComponent(new Renderable());
        world.addEntity(entity);
        entities.push(entity);
      }

      renderer.update(scene, 16);

      expect(renderer.createMeshCalls).toHaveLength(5);
      expect(renderer.getMeshMap().size).toBe(5);
    });

    it("handles entity re-creation (same ID)", () => {
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16);
      expect(renderer.getMeshMap().size).toBe(1);

      world.removeEntity(entity.id);
      renderer.update(scene, 16);
      expect(renderer.getMeshMap().size).toBe(0);

      // Re-add same entity
      world.addEntity(entity);
      renderer.update(scene, 16);
      expect(renderer.getMeshMap().size).toBe(1);
      expect(renderer.createMeshCalls).toHaveLength(2); // Created twice
    });

    it("does not update after clear()", () => {
      const entity = new Entity();
      entity.addComponent(new Position(1, 2, 3));
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      renderer.update(scene, 16);
      renderer.clear();
      renderer.update(scene, 16);

      // Should re-create after clear
      expect(renderer.getMeshMap().size).toBe(1);
      expect(renderer.createMeshCalls).toHaveLength(2);
    });
  });

  describe("Multiple Frames", () => {
    it("maintains consistent state across frames", () => {
      const entity = new Entity();
      const pos = new Position(0, 0, 0);
      entity.addComponent(pos);
      entity.addComponent(new Renderable());
      world.addEntity(entity);

      // Frame 1: Create
      renderer.update(scene, 16);
      expect(renderer.createMeshCalls).toHaveLength(1);

      // Frame 2-5: Update
      for (let i = 0; i < 4; i++) {
        pos.x = i;
        renderer.update(scene, 16);
      }

      expect(renderer.createMeshCalls).toHaveLength(1); // Still only 1 create
      expect(renderer.updateMeshCalls).toHaveLength(5); // 5 updates total
    });
  });
});
