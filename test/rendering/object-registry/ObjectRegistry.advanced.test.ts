/**
 * ObjectRegistry Advanced Operations Tests
 *
 * Tests for bulk operations, disposal coordination, and edge cases.
 * Validates advanced registry features and error handling.
 */

import { ObjectRegistry } from "@rendering/ObjectRegistry";
import * as THREE from "three";
import { TestGeometries, TestMaterials, TestThreeObjects } from "../../fixtures";
import { createTestRegistry, expectRegistryEntry } from "../../helpers/renderers";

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
