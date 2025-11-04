/**
 * ObjectRegistry CRUD Tests
 *
 * Basic create, read, update, and delete operations for the registry.
 * Tests fundamental registry operations and error handling.
 */

import { ObjectRegistry } from "@rendering/ObjectRegistry";
import { TestThreeObjects } from "../../fixtures";
import { createTestRegistry, expectRegistryEntry } from "../../helpers/renderers";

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
