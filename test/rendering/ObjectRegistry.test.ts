/**
 * ObjectRegistry Tests
 *
 * Comprehensive test suite for centralized Three.js object registry
 * with O(1) lookups, tag-based queries, and lifecycle events.
 */

import { ObjectRegistry } from "@rendering/ObjectRegistry";
import type { RegistryEntry } from "@rendering/ObjectRegistryTypes";
import * as THREE from "three";
import { TestGeometries, TestMaterials, TestThreeObjects } from "../fixtures";
import { createTestRegistry, expectRegistryEntry, expectRegistryHasIds, expectRegistrySize } from "../helpers/renderers";

describe("ObjectRegistry - Core CRUD", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = createTestRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should create a new registry entry", () => {
    const mesh = TestThreeObjects.mesh();
    const handle = registry.create({
      id: "test-mesh",
      object: mesh,
    });

    expect(handle.id).toBe("test-mesh");
    expectRegistryEntry(registry, "test-mesh", { exists: true });
    expect(registry.get("test-mesh")).toBe(mesh);
  });

  it("should retrieve object by id", () => {
    const mesh = TestThreeObjects.mesh();
    registry.create({ id: "mesh-1", object: mesh });

    const retrieved = registry.get("mesh-1");
    expect(retrieved).toBe(mesh);
  });

  it("should return undefined for non-existent id", () => {
    const result = registry.get("non-existent");
    expect(result).toBeUndefined();
  });

  it("should check if id exists", () => {
    const mesh = TestThreeObjects.mesh();
    registry.create({ id: "mesh-1", object: mesh });

    expectRegistryEntry(registry, "mesh-1", { exists: true });
    expectRegistryEntry(registry, "non-existent", { exists: false });
  });

  it("should remove entry by id", () => {
    const mesh = TestThreeObjects.mesh();
    registry.create({ id: "mesh-1", object: mesh });

    expectRegistryEntry(registry, "mesh-1", { exists: true });

    registry.remove("mesh-1");

    expectRegistryEntry(registry, "mesh-1", { exists: false });
  });

  it("should throw error when creating duplicate id", () => {
    const mesh1 = TestThreeObjects.mesh();
    const mesh2 = TestThreeObjects.mesh();

    registry.create({ id: "duplicate", object: mesh1 });

    expect(() => {
      registry.create({ id: "duplicate", object: mesh2 });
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
    registry = createTestRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should store tags with entry", () => {
    const mesh = TestThreeObjects.mesh();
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
    registry.create({ id: "planet-1", object: TestThreeObjects.mesh(), tags: ["planet"] });
    registry.create({
      id: "planet-2",
      object: TestThreeObjects.mesh(),
      tags: ["planet", "gas-giant"],
    });
    registry.create({ id: "star", object: TestThreeObjects.mesh(), tags: ["star"] });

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
    const mesh = TestThreeObjects.mesh();
    registry.create({
      id: "earth",
      object: mesh,
      meta: {
        mass: 5.972e24,
        radius: 6371,
        type: "terrestrial",
      },
    });

    expectRegistryEntry(registry, "earth", {
      meta: { mass: 5.972e24, radius: 6371, type: "terrestrial" },
    });
  });

  it("should store layer information", () => {
    const mesh = TestThreeObjects.mesh();
    registry.create({ id: "layered-object", object: mesh, layer: 2 });

    expectRegistryEntry(registry, "layered-object", { layer: 2 });
  });
});

describe("ObjectRegistry - Query & Filtering", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = createTestRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should get all entries", () => {
    registry.create({ id: "mesh-1", object: TestThreeObjects.mesh() });
    registry.create({ id: "mesh-2", object: TestThreeObjects.mesh() });
    registry.create({ id: "mesh-3", object: TestThreeObjects.mesh() });

    expectRegistrySize(registry, 3);
    expectRegistryHasIds(registry, ["mesh-1", "mesh-2", "mesh-3"]);
  });

  it("should query by tag filter", () => {
    registry.create({ id: "obj-1", object: TestThreeObjects.mesh(), tags: ["red"] });
    registry.create({ id: "obj-2", object: TestThreeObjects.mesh(), tags: ["blue"] });
    registry.create({ id: "obj-3", object: TestThreeObjects.mesh(), tags: ["red"] });

    const redObjects = registry.query({ tag: "red" });
    expect(redObjects.length).toBe(2);
    expect(redObjects.map((e: RegistryEntry) => e.id).sort()).toEqual(["obj-1", "obj-3"]);
  });

  it("should query by layer filter", () => {
    registry.create({ id: "obj-1", object: TestThreeObjects.mesh(), layer: 0 });
    registry.create({ id: "obj-2", object: TestThreeObjects.mesh(), layer: 1 });
    registry.create({ id: "obj-3", object: TestThreeObjects.mesh(), layer: 1 });

    const layer1Objects = registry.query({ layer: 1 });
    expect(layer1Objects.length).toBe(2);
    expect(layer1Objects.map((e: RegistryEntry) => e.id).sort()).toEqual(["obj-2", "obj-3"]);
  });

  it("should query by custom predicate", () => {
    registry.create({ id: "small", object: TestThreeObjects.mesh(), meta: { size: 10 } });
    registry.create({ id: "medium", object: TestThreeObjects.mesh(), meta: { size: 50 } });
    registry.create({ id: "large", object: TestThreeObjects.mesh(), meta: { size: 100 } });

    const largeObjects = registry.query({
      predicate: (e: RegistryEntry) => (e.meta?.size as number) > 40,
    });

    expect(largeObjects.length).toBe(2);
    expect(largeObjects.map((e: RegistryEntry) => e.id).sort()).toEqual(["large", "medium"]);
  });

  it("should combine tag and layer filters", () => {
    registry.create({ id: "obj-1", object: TestThreeObjects.mesh(), tags: ["planet"], layer: 0 });
    registry.create({ id: "obj-2", object: TestThreeObjects.mesh(), tags: ["planet"], layer: 1 });
    registry.create({ id: "obj-3", object: TestThreeObjects.mesh(), tags: ["star"], layer: 1 });

    const result = registry.query({ tag: "planet", layer: 1 });
    expect(result.length).toBe(1);
    expect(result[0].id).toBe("obj-2");
  });

  it("should return empty array when no matches", () => {
    registry.create({ id: "obj-1", object: TestThreeObjects.mesh(), tags: ["foo"] });

    const result = registry.query({ tag: "bar" });
    expect(result).toEqual([]);
  });
});

describe("ObjectRegistry - Lifecycle Events", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = createTestRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should emit 'added' event when entry created", () => {
    const mesh = TestThreeObjects.mesh();
    const addedSpy = jest.fn();
    registry.on("added", addedSpy);

    registry.create({ id: "new-mesh", object: mesh });

    expect(addedSpy).toHaveBeenCalledTimes(1);
    expect(addedSpy).toHaveBeenCalledWith(expect.objectContaining({ id: "new-mesh", object: mesh }));
  });

  it("should emit 'removed' event when entry removed", () => {
    const mesh = TestThreeObjects.mesh();
    const removedSpy = jest.fn();

    registry.create({ id: "mesh-1", object: mesh });
    registry.on("removed", removedSpy);
    registry.remove("mesh-1");

    expect(removedSpy).toHaveBeenCalledTimes(1);
    expect(removedSpy).toHaveBeenCalledWith(expect.objectContaining({ id: "mesh-1", object: mesh }));
  });

  it("should emit 'updated' event when entry updated", () => {
    const mesh = TestThreeObjects.mesh();
    const updatedSpy = jest.fn();

    const handle = registry.create({ id: "mesh-1", object: mesh });
    registry.on("updated", updatedSpy);
    handle.update({ position: { x: 1, y: 2, z: 3 } });

    expect(updatedSpy).toHaveBeenCalledTimes(1);
    expect(updatedSpy).toHaveBeenCalledWith(expect.objectContaining({ id: "mesh-1" }));
  });

  it("should support multiple event listeners", () => {
    const listener1 = jest.fn();
    const listener2 = jest.fn();

    registry.on("added", listener1);
    registry.on("added", listener2);

    registry.create({ id: "mesh-1", object: TestThreeObjects.mesh() });

    expect(listener1).toHaveBeenCalledTimes(1);
    expect(listener2).toHaveBeenCalledTimes(1);
  });

  it("should unsubscribe event listener", () => {
    const addedSpy = jest.fn();
    const unsubscribe = registry.on("added", addedSpy);

    registry.create({ id: "mesh-1", object: TestThreeObjects.mesh() });
    expect(addedSpy).toHaveBeenCalledTimes(1);

    unsubscribe();

    registry.create({ id: "mesh-2", object: TestThreeObjects.mesh() });
    expect(addedSpy).toHaveBeenCalledTimes(1); // Still 1, not called again
  });

  it("should handle errors in event listeners gracefully", () => {
    const faultyListener = jest.fn(() => {
      throw new Error("Listener error");
    });
    const goodListener = jest.fn();

    registry.on("added", faultyListener);
    registry.on("added", goodListener);

    expect(() => {
      registry.create({ id: "mesh-1", object: TestThreeObjects.mesh() });
    }).not.toThrow();

    expect(goodListener).toHaveBeenCalled();
  });
});

describe("ObjectRegistry - RegistryHandle", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = createTestRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should update object position via handle", () => {
    const mesh = TestThreeObjects.mesh();
    const handle = registry.create({ id: "mesh-1", object: mesh });

    handle.update({ position: { x: 10, y: 20, z: 30 } });

    expect(mesh.position.x).toBe(10);
    expect(mesh.position.y).toBe(20);
    expect(mesh.position.z).toBe(30);
  });

  it("should update object rotation via handle (Euler)", () => {
    const mesh = TestThreeObjects.mesh();
    if (!mesh.rotation) {
      (mesh as any).rotation = new THREE.Euler();
    }

    const handle = registry.create({ id: "mesh-1", object: mesh });
    const euler = new THREE.Euler(Math.PI / 4, Math.PI / 2, 0);

    handle.update({ rotation: euler });

    expect(mesh.rotation.x).toBeCloseTo(Math.PI / 4);
    expect(mesh.rotation.y).toBeCloseTo(Math.PI / 2);
    expect(mesh.rotation.z).toBe(0);
  });

  it("should update object rotation via handle (Quaternion)", () => {
    const mesh = TestThreeObjects.mesh();
    const handle = registry.create({ id: "mesh-1", object: mesh });
    const quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 4, 0, 0));

    handle.update({ rotation: quaternion });

    expect(mesh.quaternion.x).toBeCloseTo(quaternion.x);
    expect(mesh.quaternion.y).toBeCloseTo(quaternion.y);
    expect(mesh.quaternion.z).toBeCloseTo(quaternion.z);
    expect(mesh.quaternion.w).toBeCloseTo(quaternion.w);
  });

  it("should set visibility via handle", () => {
    const mesh = TestThreeObjects.mesh();
    if (mesh.visible === undefined) {
      (mesh as any).visible = true;
    }

    const handle = registry.create({ id: "mesh-1", object: mesh });

    expect(mesh.visible).toBe(true);

    handle.setVisibility(false);
    expect(mesh.visible).toBe(false);

    handle.setVisibility(true);
    expect(mesh.visible).toBe(true);
  });

  it("should add tag via handle", () => {
    const handle = registry.create({
      id: "mesh-1",
      object: TestThreeObjects.mesh(),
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
    const handle = registry.create({
      id: "mesh-1",
      object: TestThreeObjects.mesh(),
      tags: ["tag1", "tag2", "tag3"],
    });

    handle.removeTag("tag2");

    const entry = registry.getAll()[0];
    expect(entry.tags).toContain("tag1");
    expect(entry.tags).not.toContain("tag2");
    expect(entry.tags).toContain("tag3");
  });

  it("should dispose entry via handle", () => {
    const handle = registry.create({ id: "mesh-1", object: TestThreeObjects.mesh() });

    expectRegistryEntry(registry, "mesh-1", { exists: true });

    handle.dispose();

    expectRegistryEntry(registry, "mesh-1", { exists: false });
  });

  it("should handle double dispose via handle gracefully", () => {
    const handle = registry.create({ id: "mesh-1", object: TestThreeObjects.mesh() });

    handle.dispose();

    expect(() => {
      handle.dispose();
    }).not.toThrow();
  });
});

describe("ObjectRegistry - Bulk Operations", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = createTestRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should clear all entries", () => {
    registry.create({ id: "mesh-1", object: TestThreeObjects.mesh() });
    registry.create({ id: "mesh-2", object: TestThreeObjects.mesh() });
    registry.create({ id: "mesh-3", object: TestThreeObjects.mesh() });

    expect(registry.getAll().length).toBe(3);

    registry.clear();

    expect(registry.getAll().length).toBe(0);
    expect(registry.has("mesh-1")).toBe(false);
    expect(registry.has("mesh-2")).toBe(false);
    expect(registry.has("mesh-3")).toBe(false);
  });

  it("should clear with preserved tags", () => {
    registry.create({ id: "mesh-1", object: TestThreeObjects.mesh(), tags: ["preserve"] });
    registry.create({ id: "mesh-2", object: TestThreeObjects.mesh(), tags: ["remove"] });
    registry.create({
      id: "mesh-3",
      object: TestThreeObjects.mesh(),
      tags: ["preserve", "remove"],
    });

    registry.clear({ preserveTags: ["preserve"] });

    expect(registry.getAll().length).toBe(2);
    expectRegistryEntry(registry, "mesh-1", { exists: true });
    expectRegistryEntry(registry, "mesh-2", { exists: false });
    expectRegistryEntry(registry, "mesh-3", { exists: true });
  });

  it("should remove entries by tag", () => {
    registry.create({ id: "mesh-1", object: TestThreeObjects.mesh(), tags: ["planet"] });
    registry.create({ id: "mesh-2", object: TestThreeObjects.mesh(), tags: ["star"] });
    registry.create({
      id: "mesh-3",
      object: TestThreeObjects.mesh(),
      tags: ["planet", "gas-giant"],
    });

    registry.removeByTag("planet");

    expect(registry.getAll().length).toBe(1);
    expectRegistryEntry(registry, "mesh-1", { exists: false });
    expectRegistryEntry(registry, "mesh-2", { exists: true });
    expectRegistryEntry(registry, "mesh-3", { exists: false });
  });

  it("should emit removed events for bulk operations", () => {
    const removedSpy = jest.fn();

    registry.create({ id: "mesh-1", object: TestThreeObjects.mesh() });
    registry.create({ id: "mesh-2", object: TestThreeObjects.mesh() });

    registry.on("removed", removedSpy);

    registry.clear();

    expect(removedSpy).toHaveBeenCalledTimes(2);
  });
});

describe("ObjectRegistry - Disposal Coordination", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = createTestRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should dispose entry and remove from registry", () => {
    const mesh = TestThreeObjects.mesh({
      geometry: TestGeometries.box(),
      material: TestMaterials.basic(),
    });

    registry.create({ id: "mesh-1", object: mesh });

    expectRegistryEntry(registry, "mesh-1", { exists: true });

    registry.dispose("mesh-1");

    expectRegistryEntry(registry, "mesh-1", { exists: false });
  });

  it("should handle dispose of non-mesh objects", () => {
    const light = new THREE.DirectionalLight();

    expect(() => {
      registry.create({ id: "light-1", object: light });
      registry.dispose("light-1");
    }).not.toThrow();

    expectRegistryEntry(registry, "light-1", { exists: false });
  });

  it("should dispose registry and all entries", () => {
    const mesh1 = TestThreeObjects.mesh({
      geometry: TestGeometries.box(),
      material: TestMaterials.basic(),
    });
    const mesh2 = TestThreeObjects.mesh({
      geometry: TestGeometries.sphere(),
      material: TestMaterials.basic(),
    });

    registry.create({ id: "mesh-1", object: mesh1 });
    registry.create({ id: "mesh-2", object: mesh2 });

    expect(registry.getAll().length).toBe(2);

    registry.dispose();

    expect(registry.getAll().length).toBe(0);
  });

  it("should prevent operations after registry disposal", () => {
    registry.dispose();

    expect(() => {
      registry.create({ id: "mesh-1", object: TestThreeObjects.mesh() });
    }).toThrow("disposed");
  });
});

describe("ObjectRegistry - Edge Cases", () => {
  let registry: ObjectRegistry;

  beforeEach(() => {
    registry = createTestRegistry();
  });

  afterEach(() => {
    registry.dispose();
  });

  it("should handle empty tags array", () => {
    const handle = registry.create({
      id: "mesh-1",
      object: TestThreeObjects.mesh(),
      tags: [],
    });

    expect(handle.id).toBe("mesh-1");

    const byTag = registry.getByTag("anything");
    expect(byTag.length).toBe(0);
  });

  it("should handle undefined tags", () => {
    registry.create({ id: "mesh-1", object: TestThreeObjects.mesh() });

    const entries = registry.getAll();
    expect(entries[0].tags).toBeUndefined();
  });

  it("should handle entries without metadata", () => {
    registry.create({ id: "mesh-1", object: TestThreeObjects.mesh() });

    const entries = registry.getAll();
    expect(entries[0].meta).toBeUndefined();
  });

  it("should handle removing tag that doesn't exist", () => {
    const handle = registry.create({
      id: "mesh-1",
      object: TestThreeObjects.mesh(),
      tags: ["tag1"],
    });

    expect(() => {
      handle.removeTag("non-existent");
    }).not.toThrow();
  });

  it("should handle adding duplicate tag", () => {
    const handle = registry.create({
      id: "mesh-1",
      object: TestThreeObjects.mesh(),
      tags: ["tag1"],
    });

    handle.addTag("tag1");

    const entry = registry.getAll()[0];
    const tag1Count = entry.tags?.filter((t: string) => t === "tag1").length;
    expect(tag1Count).toBe(1);
  });
});
