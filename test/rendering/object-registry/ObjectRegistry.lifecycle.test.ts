/**
 * ObjectRegistry Lifecycle & Handle Tests
 *
 * Tests for registry lifecycle events and RegistryHandle operations.
 * Validates event emission, handle updates, and handle disposal.
 */

import { ObjectRegistry } from "@rendering/ObjectRegistry";
import * as THREE from "three";
import { TestThreeObjects } from "../../fixtures";
import { createTestRegistry, expectRegistryEntry } from "../../helpers/renderers";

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
