/**
 * ObjectRegistry Test Helpers
 *
 * Common setup, teardown, and assertion patterns for ObjectRegistry tests.
 * Reduces boilerplate and ensures consistent test patterns.
 *
 * Usage:
 * ```typescript
 * const { registry, objects } = createRegistryWithObjects(5);
 * expectRegistryEntry(registry, 'test-id', { exists: true, tags: ['mesh'] });
 * ```
 */
import { ObjectRegistry } from "@rendering/ObjectRegistry";
import * as THREE from "three";
import { TestThreeObjects } from "../../fixtures/threeObjects";

/**
 * Create a fresh ObjectRegistry instance for testing
 */
export function createTestRegistry(): ObjectRegistry {
  return new ObjectRegistry();
}

/**
 * Create a registry pre-populated with test objects
 */
export function createRegistryWithObjects(
  count: number,
  options?: {
    tags?: string[];
    metadata?: Record<string, any>;
    objectType?: "mesh" | "group" | "line";
  }
): {
  registry: ObjectRegistry;
  objects: THREE.Object3D[];
} {
  const registry = new ObjectRegistry();
  const objects: THREE.Object3D[] = [];

  for (let i = 0; i < count; i++) {
    let object: THREE.Object3D;

    switch (options?.objectType) {
      case "group":
        object = TestThreeObjects.group();
        break;
      case "line":
        object = TestThreeObjects.lineSimple({ x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 });
        break;
      case "mesh":
      default:
        object = TestThreeObjects.mesh();
        break;
    }

    registry.create({
      id: `test-${i}`,
      object,
      tags: options?.tags,
      meta: options?.metadata,
    });

    objects.push(object);
  }

  return { registry, objects };
}

/**
 * Create a registry with objects of different types
 */
export function createRegistryWithMixedObjects(): {
  registry: ObjectRegistry;
  meshes: THREE.Mesh[];
  groups: THREE.Group[];
  lines: THREE.Line[];
} {
  const registry = new ObjectRegistry();
  const meshes: THREE.Mesh[] = [];
  const groups: THREE.Group[] = [];
  const lines: THREE.Line[] = [];

  // Create meshes
  for (let i = 0; i < 3; i++) {
    const mesh = TestThreeObjects.mesh();
    registry.create({ id: `mesh-${i}`, object: mesh, tags: ["mesh"] });
    meshes.push(mesh);
  }

  // Create groups
  for (let i = 0; i < 2; i++) {
    const group = TestThreeObjects.group();
    registry.create({ id: `group-${i}`, object: group, tags: ["group"] });
    groups.push(group);
  }

  // Create lines
  for (let i = 0; i < 2; i++) {
    const line = TestThreeObjects.lineSimple({ x: 0, y: 0, z: 0 }, { x: i, y: i, z: i });
    registry.create({ id: `line-${i}`, object: line, tags: ["line"] });
    lines.push(line);
  }

  return { registry, meshes, groups, lines };
}

/**
 * Assert registry entry matches expectations
 */
export function expectRegistryEntry(
  registry: ObjectRegistry,
  id: string,
  assertions: {
    exists?: boolean;
    tags?: string[];
    meta?: Record<string, any>;
    layer?: number;
  }
): void {
  const exists = registry.has(id);
  const object = registry.get(id);

  if (assertions.exists === false) {
    expect(exists).toBe(false);
    expect(object).toBeUndefined();
    return;
  }

  expect(exists).toBe(true);
  expect(object).toBeDefined();

  if (assertions.tags) {
    const entries = registry.getByTag(assertions.tags[0]);
    const entry = entries.find((e) => e.id === id);
    expect(entry).toBeDefined();
    expect(entry?.tags).toEqual(expect.arrayContaining(assertions.tags));
  }

  if (assertions.meta) {
    const allEntries = registry.getAll();
    const entry = allEntries.find((e) => e.id === id);
    expect(entry?.meta).toMatchObject(assertions.meta);
  }

  if (assertions.layer !== undefined) {
    const allEntries = registry.getAll();
    const entry = allEntries.find((e) => e.id === id);
    expect(entry?.layer).toBe(assertions.layer);
  }
}

/**
 * Assert registry has expected number of entries
 */
export function expectRegistrySize(registry: ObjectRegistry, expectedSize: number): void {
  const allEntries = registry.getAll();
  expect(allEntries).toHaveLength(expectedSize);
}

/**
 * Assert registry contains specific IDs
 */
export function expectRegistryHasIds(registry: ObjectRegistry, ids: string[]): void {
  ids.forEach((id) => {
    expect(registry.has(id)).toBe(true);
  });
}

/**
 * Assert query by tag returns expected count
 */
export function expectTagQuery(registry: ObjectRegistry, tag: string, expectedCount: number): THREE.Object3D[] {
  const entries = registry.getByTag(tag);
  expect(entries).toHaveLength(expectedCount);
  return entries.map((e) => e.object);
}

/**
 * Clean up registry and dispose all objects
 */
export function cleanupRegistry(registry: ObjectRegistry): void {
  const entries = registry.getAll();
  entries.forEach((entry) => {
    TestThreeObjects.dispose(entry.object);
  });
  registry.dispose();
}
