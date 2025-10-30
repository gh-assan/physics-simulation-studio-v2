/**
 * ObjectRegistry Tests
 *
 * Comprehensive test suite for centralized Three.js object registry
 * with O(1) lookups, tag-based queries, and lifecycle events.
 */

import { ObjectRegistry } from "@rendering/ObjectRegistry";
import type { RegistryEntry } from "@rendering/ObjectRegistryTypes";
import * as THREE from "three";

describe("ObjectRegistry - Core CRUD", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = new ObjectRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should create a new registry entry", () => {
    const mesh = new THREE.Mesh();
    const handle = registry.create({
      id: "test-mesh",
      object: mesh,
    });

    expect(handle.id).toBe("test-mesh");
    expect(registry.has("test-mesh")).toBe(true);
    expect(registry.get("test-mesh")).toBe(mesh);
  });

  it("should retrieve object by id", () => {
    const mesh = new THREE.Mesh();
    registry.create({
      id: "mesh-1",
      object: mesh,
    });

    const retrieved = registry.get("mesh-1");
    expect(retrieved).toBe(mesh);
  });

  it("should return undefined for non-existent id", () => {
    const result = registry.get("non-existent");
    expect(result).toBeUndefined();
  });

  it("should check if id exists", () => {
    const mesh = new THREE.Mesh();
    registry.create({
      id: "mesh-1",
      object: mesh,
    });

    expect(registry.has("mesh-1")).toBe(true);
    expect(registry.has("non-existent")).toBe(false);
  });

  it("should remove entry by id", () => {
    const mesh = new THREE.Mesh();
    registry.create({
      id: "mesh-1",
      object: mesh,
    });

    expect(registry.has("mesh-1")).toBe(true);

    registry.remove("mesh-1");

    expect(registry.has("mesh-1")).toBe(false);
    expect(registry.get("mesh-1")).toBeUndefined();
  });

  it("should throw error when creating duplicate id", () => {
    const mesh1 = new THREE.Mesh();
    const mesh2 = new THREE.Mesh();

    registry.create({
      id: "duplicate",
      object: mesh1,
    });

    expect(() => {
      registry.create({
        id: "duplicate",
        object: mesh2,
      });
    }).toThrow("duplicate");
  });

  it("should handle remove of non-existent id gracefully", () => {
    expect(() => {
      registry.remove("non-existent");
    }).not.toThrow();
  });
});

describe("ObjectRegistry - Tags & Metadata", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = new ObjectRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should store tags with entry", () => {
    const mesh = new THREE.Mesh();
    registry.create({
      id: "planet",
      object: mesh,
      tags: ["celestial", "planet", "interactive"],
    });

    const entries = registry.getByTag("planet");
    expect(entries.length).toBe(1);
    expect(entries[0].id).toBe("planet");
    expect(entries[0].tags).toContain("celestial");
    expect(entries[0].tags).toContain("planet");
    expect(entries[0].tags).toContain("interactive");
  });

  it("should query entries by tag", () => {
    const mesh1 = new THREE.Mesh();
    const mesh2 = new THREE.Mesh();
    const mesh3 = new THREE.Mesh();

    registry.create({
      id: "planet-1",
      object: mesh1,
      tags: ["planet"],
    });

    registry.create({
      id: "planet-2",
      object: mesh2,
      tags: ["planet", "gas-giant"],
    });

    registry.create({
      id: "star",
      object: mesh3,
      tags: ["star"],
    });

    const planets = registry.getByTag("planet");
    expect(planets.length).toBe(2);
    expect(planets.map((e: RegistryEntry) => e.id).sort()).toEqual(["planet-1", "planet-2"]);

    const stars = registry.getByTag("star");
    expect(stars.length).toBe(1);
    expect(stars[0].id).toBe("star");
  });

  it("should return empty array for non-existent tag", () => {
    const result = registry.getByTag("non-existent");
    expect(result).toEqual([]);
  });

  it("should store metadata with entry", () => {
    const mesh = new THREE.Mesh();
    registry.create({
      id: "earth",
      object: mesh,
      meta: {
        mass: 5.972e24,
        radius: 6371,
        type: "terrestrial",
      },
    });

    const entries = registry.getAll();
    expect(entries.length).toBe(1);
    expect(entries[0].meta?.mass).toBe(5.972e24);
    expect(entries[0].meta?.radius).toBe(6371);
    expect(entries[0].meta?.type).toBe("terrestrial");
  });

  it("should store layer information", () => {
    const mesh = new THREE.Mesh();
    registry.create({
      id: "layered-object",
      object: mesh,
      layer: 2,
    });

    const entries = registry.getAll();
    expect(entries[0].layer).toBe(2);
  });
});

describe("ObjectRegistry - Query & Filtering", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = new ObjectRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should get all entries", () => {
    const mesh1 = new THREE.Mesh();
    const mesh2 = new THREE.Mesh();
    const mesh3 = new THREE.Mesh();

    registry.create({ id: "mesh-1", object: mesh1 });
    registry.create({ id: "mesh-2", object: mesh2 });
    registry.create({ id: "mesh-3", object: mesh3 });

    const all = registry.getAll();
    expect(all.length).toBe(3);
    expect(all.map((e: RegistryEntry) => e.id).sort()).toEqual(["mesh-1", "mesh-2", "mesh-3"]);
  });

  it("should query by tag filter", () => {
    const mesh1 = new THREE.Mesh();
    const mesh2 = new THREE.Mesh();
    const mesh3 = new THREE.Mesh();

    registry.create({ id: "obj-1", object: mesh1, tags: ["red"] });
    registry.create({ id: "obj-2", object: mesh2, tags: ["blue"] });
    registry.create({ id: "obj-3", object: mesh3, tags: ["red"] });

    const redObjects = registry.query({ tag: "red" });
    expect(redObjects.length).toBe(2);
    expect(redObjects.map((e: RegistryEntry) => e.id).sort()).toEqual(["obj-1", "obj-3"]);
  });

  it("should query by layer filter", () => {
    const mesh1 = new THREE.Mesh();
    const mesh2 = new THREE.Mesh();
    const mesh3 = new THREE.Mesh();

    registry.create({ id: "obj-1", object: mesh1, layer: 0 });
    registry.create({ id: "obj-2", object: mesh2, layer: 1 });
    registry.create({ id: "obj-3", object: mesh3, layer: 1 });

    const layer1Objects = registry.query({ layer: 1 });
    expect(layer1Objects.length).toBe(2);
    expect(layer1Objects.map((e: RegistryEntry) => e.id).sort()).toEqual(["obj-2", "obj-3"]);
  });

  it("should query by custom predicate", () => {
    const mesh1 = new THREE.Mesh();
    const mesh2 = new THREE.Mesh();
    const mesh3 = new THREE.Mesh();

    registry.create({
      id: "small",
      object: mesh1,
      meta: { size: 10 },
    });
    registry.create({
      id: "medium",
      object: mesh2,
      meta: { size: 50 },
    });
    registry.create({
      id: "large",
      object: mesh3,
      meta: { size: 100 },
    });

    const largeObjects = registry.query({
      predicate: (e: RegistryEntry) => (e.meta?.size as number) > 40,
    });

    expect(largeObjects.length).toBe(2);
    expect(largeObjects.map((e: RegistryEntry) => e.id).sort()).toEqual(["large", "medium"]);
  });

  it("should combine tag and layer filters", () => {
    const mesh1 = new THREE.Mesh();
    const mesh2 = new THREE.Mesh();
    const mesh3 = new THREE.Mesh();

    registry.create({
      id: "obj-1",
      object: mesh1,
      tags: ["planet"],
      layer: 0,
    });
    registry.create({
      id: "obj-2",
      object: mesh2,
      tags: ["planet"],
      layer: 1,
    });
    registry.create({
      id: "obj-3",
      object: mesh3,
      tags: ["star"],
      layer: 1,
    });

    const result = registry.query({ tag: "planet", layer: 1 });
    expect(result.length).toBe(1);
    expect(result[0].id).toBe("obj-2");
  });

  it("should return empty array when no matches", () => {
    const mesh = new THREE.Mesh();
    registry.create({ id: "obj-1", object: mesh, tags: ["foo"] });

    const result = registry.query({ tag: "bar" });
    expect(result).toEqual([]);
  });
});

describe("ObjectRegistry - Lifecycle Events", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = new ObjectRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should emit 'added' event when entry created", () => {
    const mesh = new THREE.Mesh();
    const addedSpy = jest.fn();

    registry.on("added", addedSpy);

    registry.create({
      id: "new-mesh",
      object: mesh,
    });

    expect(addedSpy).toHaveBeenCalledTimes(1);
    expect(addedSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "new-mesh",
        object: mesh,
      })
    );
  });

  it("should emit 'removed' event when entry removed", () => {
    const mesh = new THREE.Mesh();
    const removedSpy = jest.fn();

    registry.create({
      id: "mesh-1",
      object: mesh,
    });

    registry.on("removed", removedSpy);

    registry.remove("mesh-1");

    expect(removedSpy).toHaveBeenCalledTimes(1);
    expect(removedSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "mesh-1",
        object: mesh,
      })
    );
  });

  it("should emit 'updated' event when entry updated", () => {
    const mesh = new THREE.Mesh();
    const updatedSpy = jest.fn();

    const handle = registry.create({
      id: "mesh-1",
      object: mesh,
    });

    registry.on("updated", updatedSpy);

    handle.update({ position: { x: 1, y: 2, z: 3 } });

    expect(updatedSpy).toHaveBeenCalledTimes(1);
    expect(updatedSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "mesh-1",
      })
    );
  });

  it("should support multiple event listeners", () => {
    const mesh = new THREE.Mesh();
    const listener1 = jest.fn();
    const listener2 = jest.fn();

    registry.on("added", listener1);
    registry.on("added", listener2);

    registry.create({
      id: "mesh-1",
      object: mesh,
    });

    expect(listener1).toHaveBeenCalledTimes(1);
    expect(listener2).toHaveBeenCalledTimes(1);
  });

  it("should unsubscribe event listener", () => {
    const mesh = new THREE.Mesh();
    const addedSpy = jest.fn();

    const unsubscribe = registry.on("added", addedSpy);

    registry.create({
      id: "mesh-1",
      object: mesh,
    });

    expect(addedSpy).toHaveBeenCalledTimes(1);

    unsubscribe();

    registry.create({
      id: "mesh-2",
      object: new THREE.Mesh(),
    });

    // Still 1, not called again
    expect(addedSpy).toHaveBeenCalledTimes(1);
  });

  it("should handle errors in event listeners gracefully", () => {
    const mesh = new THREE.Mesh();
    const faultyListener = jest.fn(() => {
      throw new Error("Listener error");
    });
    const goodListener = jest.fn();

    registry.on("added", faultyListener);
    registry.on("added", goodListener);

    // Should not throw
    expect(() => {
      registry.create({
        id: "mesh-1",
        object: mesh,
      });
    }).not.toThrow();

    // Good listener should still be called
    expect(goodListener).toHaveBeenCalled();
  });
});

describe("ObjectRegistry - RegistryHandle", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = new ObjectRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should update object position via handle", () => {
    const mesh = new THREE.Mesh();
    const handle = registry.create({
      id: "mesh-1",
      object: mesh,
    });

    // Ensure position.set exists and works
    if (!mesh.position.x) {
      mesh.position.x = 0;
      mesh.position.y = 0;
      mesh.position.z = 0;
    }

    handle.update({ position: { x: 10, y: 20, z: 30 } });

    expect(mesh.position.x).toBe(10);
    expect(mesh.position.y).toBe(20);
    expect(mesh.position.z).toBe(30);
  });

  it("should update object rotation via handle (Euler)", () => {
    const mesh = new THREE.Mesh();
    // Add rotation property if it doesn't exist in mock
    if (!mesh.rotation) {
      (mesh as any).rotation = new THREE.Euler();
    }

    const handle = registry.create({
      id: "mesh-1",
      object: mesh,
    });

    const euler = new THREE.Euler(Math.PI / 4, Math.PI / 2, 0);
    handle.update({ rotation: euler });

    expect(mesh.rotation.x).toBeCloseTo(Math.PI / 4);
    expect(mesh.rotation.y).toBeCloseTo(Math.PI / 2);
    expect(mesh.rotation.z).toBe(0);
  });

  it("should update object rotation via handle (Quaternion)", () => {
    const mesh = new THREE.Mesh();
    const handle = registry.create({
      id: "mesh-1",
      object: mesh,
    });

    const quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 4, 0, 0));
    handle.update({ rotation: quaternion });

    // Check quaternion was applied
    expect(mesh.quaternion.x).toBeCloseTo(quaternion.x);
    expect(mesh.quaternion.y).toBeCloseTo(quaternion.y);
    expect(mesh.quaternion.z).toBeCloseTo(quaternion.z);
    expect(mesh.quaternion.w).toBeCloseTo(quaternion.w);
  });

  it("should set visibility via handle", () => {
    const mesh = new THREE.Mesh();
    // Add visible property if it doesn't exist in mock
    if (mesh.visible === undefined) {
      (mesh as any).visible = true;
    }

    const handle = registry.create({
      id: "mesh-1",
      object: mesh,
    });

    expect(mesh.visible).toBe(true);

    handle.setVisibility(false);
    expect(mesh.visible).toBe(false);

    handle.setVisibility(true);
    expect(mesh.visible).toBe(true);
  });

  it("should add tag via handle", () => {
    const mesh = new THREE.Mesh();
    const handle = registry.create({
      id: "mesh-1",
      object: mesh,
      tags: ["initial"],
    });

    handle.addTag("new-tag");

    const entries = registry.getByTag("new-tag");
    expect(entries.length).toBe(1);
    expect(entries[0].id).toBe("mesh-1");
    expect(entries[0].tags).toContain("initial");
    expect(entries[0].tags).toContain("new-tag");
  });

  it("should remove tag via handle", () => {
    const mesh = new THREE.Mesh();
    const handle = registry.create({
      id: "mesh-1",
      object: mesh,
      tags: ["tag1", "tag2", "tag3"],
    });

    handle.removeTag("tag2");

    const entry = registry.getAll()[0];
    expect(entry.tags).toContain("tag1");
    expect(entry.tags).not.toContain("tag2");
    expect(entry.tags).toContain("tag3");
  });

  it("should dispose entry via handle", () => {
    const mesh = new THREE.Mesh();
    const handle = registry.create({
      id: "mesh-1",
      object: mesh,
    });

    expect(registry.has("mesh-1")).toBe(true);

    handle.dispose();

    expect(registry.has("mesh-1")).toBe(false);
  });

  it("should handle double dispose via handle gracefully", () => {
    const mesh = new THREE.Mesh();
    const handle = registry.create({
      id: "mesh-1",
      object: mesh,
    });

    handle.dispose();

    expect(() => {
      handle.dispose();
    }).not.toThrow();
  });
});

describe("ObjectRegistry - Bulk Operations", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = new ObjectRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should clear all entries", () => {
    registry.create({ id: "mesh-1", object: new THREE.Mesh() });
    registry.create({ id: "mesh-2", object: new THREE.Mesh() });
    registry.create({ id: "mesh-3", object: new THREE.Mesh() });

    expect(registry.getAll().length).toBe(3);

    registry.clear();

    expect(registry.getAll().length).toBe(0);
    expect(registry.has("mesh-1")).toBe(false);
    expect(registry.has("mesh-2")).toBe(false);
    expect(registry.has("mesh-3")).toBe(false);
  });

  it("should clear with preserved tags", () => {
    registry.create({
      id: "mesh-1",
      object: new THREE.Mesh(),
      tags: ["preserve"],
    });
    registry.create({
      id: "mesh-2",
      object: new THREE.Mesh(),
      tags: ["remove"],
    });
    registry.create({
      id: "mesh-3",
      object: new THREE.Mesh(),
      tags: ["preserve", "remove"],
    });

    registry.clear({ preserveTags: ["preserve"] });

    expect(registry.getAll().length).toBe(2);
    expect(registry.has("mesh-1")).toBe(true);
    expect(registry.has("mesh-2")).toBe(false);
    expect(registry.has("mesh-3")).toBe(true);
  });

  it("should remove entries by tag", () => {
    registry.create({
      id: "mesh-1",
      object: new THREE.Mesh(),
      tags: ["planet"],
    });
    registry.create({
      id: "mesh-2",
      object: new THREE.Mesh(),
      tags: ["star"],
    });
    registry.create({
      id: "mesh-3",
      object: new THREE.Mesh(),
      tags: ["planet", "gas-giant"],
    });

    registry.removeByTag("planet");

    expect(registry.getAll().length).toBe(1);
    expect(registry.has("mesh-1")).toBe(false);
    expect(registry.has("mesh-2")).toBe(true);
    expect(registry.has("mesh-3")).toBe(false);
  });

  it("should emit removed events for bulk operations", () => {
    const removedSpy = jest.fn();

    registry.create({ id: "mesh-1", object: new THREE.Mesh() });
    registry.create({ id: "mesh-2", object: new THREE.Mesh() });

    registry.on("removed", removedSpy);

    registry.clear();

    expect(removedSpy).toHaveBeenCalledTimes(2);
  });
});

describe("ObjectRegistry - Disposal Coordination", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = new ObjectRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should dispose entry and remove from registry", () => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());

    registry.create({
      id: "mesh-1",
      object: mesh,
    });

    expect(registry.has("mesh-1")).toBe(true);

    registry.dispose("mesh-1");

    expect(registry.has("mesh-1")).toBe(false);
  });

  it("should handle dispose of non-mesh objects", () => {
    const light = new THREE.DirectionalLight();

    // Should not throw
    expect(() => {
      registry.create({
        id: "light-1",
        object: light,
      });

      registry.dispose("light-1");
    }).not.toThrow();

    expect(registry.has("light-1")).toBe(false);
  });

  it("should dispose registry and all entries", () => {
    const mesh1 = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    const mesh2 = new THREE.Mesh(new THREE.SphereGeometry(), new THREE.MeshBasicMaterial());

    registry.create({ id: "mesh-1", object: mesh1 });
    registry.create({ id: "mesh-2", object: mesh2 });

    expect(registry.getAll().length).toBe(2);

    registry.dispose();

    expect(registry.getAll().length).toBe(0);
  });

  it("should prevent operations after registry disposal", () => {
    const mesh = new THREE.Mesh();

    registry.dispose();

    expect(() => {
      registry.create({
        id: "mesh-1",
        object: mesh,
      });
    }).toThrow("disposed");
  });
});

describe("ObjectRegistry - Edge Cases", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = new ObjectRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should handle empty tags array", () => {
    const mesh = new THREE.Mesh();
    const handle = registry.create({
      id: "mesh-1",
      object: mesh,
      tags: [],
    });

    expect(handle.id).toBe("mesh-1");

    const byTag = registry.getByTag("anything");
    expect(byTag.length).toBe(0);
  });

  it("should handle undefined tags", () => {
    const mesh = new THREE.Mesh();
    registry.create({
      id: "mesh-1",
      object: mesh,
    });

    const entries = registry.getAll();
    expect(entries[0].tags).toBeUndefined();
  });

  it("should handle entries without metadata", () => {
    const mesh = new THREE.Mesh();
    registry.create({
      id: "mesh-1",
      object: mesh,
    });

    const entries = registry.getAll();
    expect(entries[0].meta).toBeUndefined();
  });

  it("should handle removing tag that doesn't exist", () => {
    const mesh = new THREE.Mesh();
    const handle = registry.create({
      id: "mesh-1",
      object: mesh,
      tags: ["tag1"],
    });

    expect(() => {
      handle.removeTag("non-existent");
    }).not.toThrow();
  });

  it("should handle adding duplicate tag", () => {
    const mesh = new THREE.Mesh();
    const handle = registry.create({
      id: "mesh-1",
      object: mesh,
      tags: ["tag1"],
    });

    handle.addTag("tag1");

    const entry = registry.getAll()[0];
    // Should not have duplicates
    const tag1Count = entry.tags?.filter((t: string) => t === "tag1").length;
    expect(tag1Count).toBe(1);
  });
});
