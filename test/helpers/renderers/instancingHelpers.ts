/**
 * InstancingService Test Helpers
 *
 * Common patterns for testing instancing functionality.
 * Simplifies batch creation, update, and validation.
 *
 * Usage:
 * ```typescript
 * const batch = createTestBatch(service, { capacity: 100 });
 * expectBatchValid(batch, { capacity: 100, castShadow: true });
 * ```
 */
import type { IInstancingService, InstanceBatch, InstanceBatchOptions } from "@rendering/InstancingServiceTypes";
import * as THREE from "three";
import { TestGeometries } from "../../fixtures/geometries";
import { TestMaterials } from "../../fixtures/materials";

/**
 * Create a test batch with sensible defaults
 */
export function createTestBatch(service: IInstancingService, options?: Partial<InstanceBatchOptions>): InstanceBatch {
  return service.createBatch({
    geometry: options?.geometry || TestGeometries.box(),
    material: options?.material || TestMaterials.basic(),
    capacity: options?.capacity || 100,
    id: options?.id,
    castShadow: options?.castShadow,
    receiveShadow: options?.receiveShadow,
    frustumCulled: options?.frustumCulled,
  });
}

/**
 * Create multiple batches with different configurations
 */
export function createTestBatches(service: IInstancingService, count: number, options?: Partial<InstanceBatchOptions>): InstanceBatch[] {
  const batches: InstanceBatch[] = [];

  for (let i = 0; i < count; i++) {
    const batch = createTestBatch(service, {
      ...options,
      id: options?.id ? `${options.id}-${i}` : undefined,
    });
    batches.push(batch);
  }

  return batches;
}

/**
 * Assert batch is valid and matches expectations
 */
export function expectBatchValid(
  batch: InstanceBatch,
  expected: {
    capacity?: number;
    castShadow?: boolean;
    receiveShadow?: boolean;
    frustumCulled?: boolean;
  }
): void {
  expect(batch).toBeDefined();
  expect(batch.id).toBeDefined();
  expect(batch.mesh).toBeInstanceOf(THREE.InstancedMesh);

  if (expected.capacity !== undefined) {
    expect(batch.mesh.count).toBe(expected.capacity);
  }

  if (expected.castShadow !== undefined) {
    expect(batch.mesh.castShadow).toBe(expected.castShadow);
  }

  if (expected.receiveShadow !== undefined) {
    expect(batch.mesh.receiveShadow).toBe(expected.receiveShadow);
  }

  if (expected.frustumCulled !== undefined) {
    expect(batch.mesh.frustumCulled).toBe(expected.frustumCulled);
  }
}

/**
 * Set instance transforms for a batch
 */
export function setInstanceTransforms(
  batch: InstanceBatch,
  instances: Array<{
    index: number;
    position?: { x: number; y: number; z: number };
    rotation?: { x: number; y: number; z: number; w: number };
    scale?: { x: number; y: number; z: number };
  }>
): void {
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 1);

  instances.forEach((instance) => {
    if (instance.position) {
      position.set(instance.position.x, instance.position.y, instance.position.z);
    }
    if (instance.rotation) {
      quaternion.set(instance.rotation.x, instance.rotation.y, instance.rotation.z, instance.rotation.w);
    }
    if (instance.scale) {
      scale.set(instance.scale.x, instance.scale.y, instance.scale.z);
    }

    matrix.compose(position, quaternion, scale);
    batch.mesh.setMatrixAt(instance.index, matrix);
  });

  batch.mesh.instanceMatrix.needsUpdate = true;
}

/**
 * Set instance colors for a batch
 */
export function setInstanceColors(batch: InstanceBatch, colors: Array<{ index: number; color: number | THREE.Color }>): void {
  if (!batch.mesh.instanceColor) {
    batch.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(batch.mesh.count * 3), 3);
  }

  const color = new THREE.Color();

  colors.forEach(({ index, color: colorValue }) => {
    if (typeof colorValue === "number") {
      color.setHex(colorValue);
    } else {
      color.copy(colorValue);
    }

    batch.mesh.setColorAt(index, color);
  });

  batch.mesh.instanceColor.needsUpdate = true;
}

/**
 * Get instance transform from a batch
 */
export function getInstanceTransform(
  batch: InstanceBatch,
  index: number
): {
  position: THREE.Vector3;
  rotation: THREE.Quaternion;
  scale: THREE.Vector3;
} {
  const matrix = new THREE.Matrix4();
  batch.mesh.getMatrixAt(index, matrix);

  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();

  matrix.decompose(position, rotation, scale);

  return { position, rotation, scale };
}

/**
 * Assert instance has expected transform
 */
export function expectInstanceTransform(
  batch: InstanceBatch,
  index: number,
  expected: {
    position?: { x: number; y: number; z: number };
    scale?: { x: number; y: number; z: number };
  },
  tolerance = 0.001
): void {
  const { position, scale } = getInstanceTransform(batch, index);

  if (expected.position) {
    expect(position.x).toBeCloseTo(expected.position.x, tolerance);
    expect(position.y).toBeCloseTo(expected.position.y, tolerance);
    expect(position.z).toBeCloseTo(expected.position.z, tolerance);
  }

  if (expected.scale) {
    expect(scale.x).toBeCloseTo(expected.scale.x, tolerance);
    expect(scale.y).toBeCloseTo(expected.scale.y, tolerance);
    expect(scale.z).toBeCloseTo(expected.scale.z, tolerance);
  }
}
