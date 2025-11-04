/**
 * ObjectRegistry Tags & Query Tests
 *
 * Tests for tag management, metadata storage, and query/filtering operations.
 * Validates tag-based lookups and flexible query capabilities.
 */

import { ObjectRegistry } from "@rendering/ObjectRegistry";
import type { RegistryEntry } from "@rendering/ObjectRegistryTypes";
import { TestThreeObjects } from "../../fixtures";
import { createTestRegistry, expectRegistryEntry, expectRegistryHasIds, expectRegistrySize } from "../../helpers/renderers";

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
