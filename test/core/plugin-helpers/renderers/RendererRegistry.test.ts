import { RendererRegistry } from "@core/plugin-helpers/renderers/RendererRegistry";
import { ObjectRegistry } from "@rendering/ObjectRegistry";
import { BoxGeometry, Mesh, MeshBasicMaterial } from "@rendering/three";

describe("RendererRegistry", () => {
  let objectRegistry: ObjectRegistry;
  let rendererRegistry: RendererRegistry;

  beforeEach(() => {
    objectRegistry = new ObjectRegistry();
    rendererRegistry = new RendererRegistry(objectRegistry);
  });

  afterEach(() => {
    objectRegistry.clear();
  });

  describe("findMeshForEntity", () => {
    it("should return mesh when entity has registered mesh", () => {
      const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const entityId = "entity-123";

      objectRegistry.create({ id: entityId, object: mesh });

      const found = rendererRegistry.findMeshForEntity(entityId);

      expect(found).toBe(mesh);
    });

    it("should return null when entity has no registered mesh", () => {
      const found = rendererRegistry.findMeshForEntity("nonexistent");

      expect(found).toBeNull();
    });

    it("should return correct mesh for specific entity among many", () => {
      const mesh1 = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const mesh2 = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const mesh3 = new Mesh(new BoxGeometry(), new MeshBasicMaterial());

      objectRegistry.create({ id: "entity-1", object: mesh1 });
      objectRegistry.create({ id: "entity-2", object: mesh2 });
      objectRegistry.create({ id: "entity-3", object: mesh3 });

      expect(rendererRegistry.findMeshForEntity("entity-1")).toBe(mesh1);
      expect(rendererRegistry.findMeshForEntity("entity-2")).toBe(mesh2);
      expect(rendererRegistry.findMeshForEntity("entity-3")).toBe(mesh3);
    });
  });

  describe("hasMeshForEntity", () => {
    it("should return true when entity has registered mesh", () => {
      const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const entityId = "entity-123";

      objectRegistry.create({ id: entityId, object: mesh });

      expect(rendererRegistry.hasMeshForEntity(entityId)).toBe(true);
    });

    it("should return false when entity has no registered mesh", () => {
      expect(rendererRegistry.hasMeshForEntity("nonexistent")).toBe(false);
    });

    it("should return false after mesh removed", () => {
      const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const entityId = "entity-123";

      objectRegistry.create({ id: entityId, object: mesh });
      expect(rendererRegistry.hasMeshForEntity(entityId)).toBe(true);

      objectRegistry.remove(entityId);
      expect(rendererRegistry.hasMeshForEntity(entityId)).toBe(false);
    });
  });

  describe("createMeshForEntity", () => {
    it("should register mesh and return handle", () => {
      const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const entityId = "entity-123";

      const handle = rendererRegistry.createMeshForEntity(entityId, mesh);

      expect(handle).toBeDefined();
      expect(handle.id).toBe(entityId);
      expect(objectRegistry.get(entityId)).toBe(mesh);
    });

    it("should allow disposing via returned handle", () => {
      const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const entityId = "entity-123";

      const handle = rendererRegistry.createMeshForEntity(entityId, mesh);
      handle.dispose();

      expect(objectRegistry.has(entityId)).toBe(false);
    });

    it("should throw when creating mesh with duplicate entity ID", () => {
      const mesh1 = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const mesh2 = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const entityId = "entity-123";

      rendererRegistry.createMeshForEntity(entityId, mesh1);

      expect(() => {
        rendererRegistry.createMeshForEntity(entityId, mesh2);
      }).toThrow();
    });
  });

  describe("removeMeshForEntity", () => {
    it("should remove mesh when entity has registered mesh", () => {
      const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const entityId = "entity-123";

      objectRegistry.create({ id: entityId, object: mesh });
      expect(objectRegistry.has(entityId)).toBe(true);

      rendererRegistry.removeMeshForEntity(entityId);

      expect(objectRegistry.has(entityId)).toBe(false);
    });

    it("should be safe to call when entity has no mesh (idempotent)", () => {
      expect(() => {
        rendererRegistry.removeMeshForEntity("nonexistent");
      }).not.toThrow();
    });

    it("should be safe to call multiple times (idempotent)", () => {
      const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const entityId = "entity-123";

      objectRegistry.create({ id: entityId, object: mesh });
      rendererRegistry.removeMeshForEntity(entityId);

      expect(() => {
        rendererRegistry.removeMeshForEntity(entityId);
      }).not.toThrow();
    });

    it("should not affect other entities", () => {
      const mesh1 = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const mesh2 = new Mesh(new BoxGeometry(), new MeshBasicMaterial());

      objectRegistry.create({ id: "entity-1", object: mesh1 });
      objectRegistry.create({ id: "entity-2", object: mesh2 });

      rendererRegistry.removeMeshForEntity("entity-1");

      expect(objectRegistry.has("entity-1")).toBe(false);
      expect(objectRegistry.has("entity-2")).toBe(true);
      expect(objectRegistry.get("entity-2")).toBe(mesh2);
    });
  });

  describe("getAllMeshesWithSources", () => {
    it("should return empty array (placeholder implementation)", () => {
      const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      objectRegistry.create({ id: "entity-123", object: mesh });

      const result = rendererRegistry.getAllMeshesWithSources();

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(0);
    });
  });

  describe("Type Safety", () => {
    it("should return same mesh object that was registered", () => {
      const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const entityId = "entity-123";

      rendererRegistry.createMeshForEntity(entityId, mesh);
      const found = rendererRegistry.findMeshForEntity(entityId);

      // Should return exact same object without type casting
      expect(found).toBe(mesh);
      expect(found).not.toBeNull();
    });
  });

  describe("Integration with ObjectRegistry", () => {
    it("should respect ObjectRegistry clear()", () => {
      const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      objectRegistry.create({ id: "entity-123", object: mesh });

      expect(rendererRegistry.hasMeshForEntity("entity-123")).toBe(true);

      objectRegistry.clear();

      expect(rendererRegistry.hasMeshForEntity("entity-123")).toBe(false);
    });

    it("should work with registry lifecycle events", () => {
      const addedHandler = jest.fn();
      const removedHandler = jest.fn();

      objectRegistry.on("added", addedHandler);
      objectRegistry.on("removed", removedHandler);

      const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const entityId = "entity-123";

      // Create should trigger added event
      rendererRegistry.createMeshForEntity(entityId, mesh);
      expect(addedHandler).toHaveBeenCalledTimes(1);

      // Remove should trigger removed event
      rendererRegistry.removeMeshForEntity(entityId);
      expect(removedHandler).toHaveBeenCalledTimes(1);
    });
  });
});
