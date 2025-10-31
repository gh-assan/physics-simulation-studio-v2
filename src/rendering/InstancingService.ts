import * as THREE from "three";
import type { Color, IInstancingService, InstanceBatch, InstanceBatchOptions, InstancingStats, Quaternion, Vector3 } from "./InstancingServiceTypes";

/**
 * Internal implementation of InstanceBatch
 */
class InstanceBatchImpl implements InstanceBatch {
  readonly id: string;
  readonly mesh: THREE.InstancedMesh;

  private _capacity: number;
  private _disposed = false;
  private _dirtyMatrix = false;
  private _dirtyColor = false;

  // Track original scales for visibility management
  private _originalScales: Map<number, THREE.Vector3> = new Map();

  // Temporary objects for transform operations
  private _tempMatrix = new THREE.Matrix4();
  private _tempPosition = new THREE.Vector3();
  private _tempRotation = new THREE.Quaternion();
  private _tempScale = new THREE.Vector3();
  private _tempColor = new THREE.Color();

  constructor(options: InstanceBatchOptions) {
    this.id = options.id || this._generateId();
    this._capacity = options.capacity;

    // Create InstancedMesh
    this.mesh = new THREE.InstancedMesh(options.geometry, options.material, options.capacity);

    // Apply options
    this.mesh.frustumCulled = options.frustumCulled ?? true;
    this.mesh.castShadow = options.castShadow ?? false;
    this.mesh.receiveShadow = options.receiveShadow ?? false;

    // Initialize instance colors (optional but recommended for per-instance coloring)
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(options.capacity * 3), 3);

    // Initialize all instances with identity matrix
    for (let i = 0; i < options.capacity; i++) {
      this.mesh.setMatrixAt(i, this._tempMatrix.identity());
      // Default white color
      this.mesh.instanceColor?.setXYZ(i, 1, 1, 1);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }

  private _generateId(): string {
    return `batch-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  private _checkDisposed(): void {
    if (this._disposed) {
      throw new Error(`Cannot operate on disposed batch "${this.id}"`);
    }
  }

  private _checkIndex(index: number, operation: string): void {
    if (index < 0 || index >= this._capacity) {
      throw new Error(`Index out of range: ${index} not in [0, ${this._capacity - 1}] for ${operation}`);
    }
  }

  private _updateInstanceMatrix(index: number): void {
    this._tempMatrix.compose(this._tempPosition, this._tempRotation, this._tempScale);
    this.mesh.setMatrixAt(index, this._tempMatrix);
    this._dirtyMatrix = true;
  }

  setTransform(index: number, position: Vector3, rotation: Quaternion, scale?: Vector3): void {
    this._checkDisposed();
    this._checkIndex(index, "setTransform");

    if (!position) {
      throw new Error("Position is required for setTransform");
    }
    if (!rotation) {
      throw new Error("Rotation is required for setTransform");
    }

    // Use default scale if not provided
    const finalScale = scale || { x: 1, y: 1, z: 1 };

    // Store original scale for visibility management
    this._originalScales.set(index, new THREE.Vector3(finalScale.x, finalScale.y, finalScale.z));

    // Build transform matrix
    this._tempPosition.set(position.x, position.y, position.z);
    this._tempRotation.set(rotation.x, rotation.y, rotation.z, rotation.w);
    this._tempScale.set(finalScale.x, finalScale.y, finalScale.z);

    this._updateInstanceMatrix(index);
  }

  setVisibility(index: number, visible: boolean): void {
    this._checkDisposed();
    this._checkIndex(index, "setVisibility");

    // Get current matrix
    this.mesh.getMatrixAt(index, this._tempMatrix);
    this._tempMatrix.decompose(this._tempPosition, this._tempRotation, this._tempScale);

    if (!visible) {
      // Store original scale before hiding
      if (!this._originalScales.has(index)) {
        this._originalScales.set(index, new THREE.Vector3(this._tempScale.x, this._tempScale.y, this._tempScale.z));
      }

      // Hide by setting scale to near-zero
      this._tempScale.set(0.00001, 0.00001, 0.00001);
    } else {
      // Restore original scale
      const originalScale = this._originalScales.get(index);
      if (originalScale) {
        this._tempScale.copy(originalScale);
      } else {
        // Default to (1,1,1) if no original scale recorded
        this._tempScale.set(1, 1, 1);
      }
    }

    // Rebuild matrix with new scale
    this._updateInstanceMatrix(index);
  }

  setColor(index: number, color: Color): void {
    this._checkDisposed();
    this._checkIndex(index, "setColor");

    if (!this.mesh.instanceColor) {
      throw new Error("Instance colors not available on this batch");
    }

    this.mesh.instanceColor.setXYZ(index, color.r, color.g, color.b);
    this._dirtyColor = true;
  }

  commit(): void {
    this._checkDisposed();

    if (this._dirtyMatrix) {
      this.mesh.instanceMatrix.needsUpdate = true;
      this._dirtyMatrix = false;
    }

    if (this._dirtyColor && this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
      this._dirtyColor = false;
    }
  }

  expand(newCapacity: number): void {
    this._checkDisposed();

    if (newCapacity <= this._capacity) {
      throw new Error(`New capacity must be greater than current capacity: ${newCapacity} <= ${this._capacity}`);
    }

    // Create new InstancedMesh with larger capacity
    const newMesh = new THREE.InstancedMesh(this.mesh.geometry, this.mesh.material, newCapacity);

    // Copy properties
    newMesh.frustumCulled = this.mesh.frustumCulled;
    newMesh.castShadow = this.mesh.castShadow;
    newMesh.receiveShadow = this.mesh.receiveShadow;

    // Create new color buffer
    newMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(newCapacity * 3), 3);

    // Copy existing instance data
    for (let i = 0; i < this._capacity; i++) {
      this.mesh.getMatrixAt(i, this._tempMatrix);
      newMesh.setMatrixAt(i, this._tempMatrix);

      if (this.mesh.instanceColor && newMesh.instanceColor) {
        const r = this.mesh.instanceColor.getX(i);
        const g = this.mesh.instanceColor.getY(i);
        const b = this.mesh.instanceColor.getZ(i);
        newMesh.instanceColor.setXYZ(i, r, g, b);
      }
    }

    // Initialize new instances with identity matrix and white color
    for (let i = this._capacity; i < newCapacity; i++) {
      newMesh.setMatrixAt(i, this._tempMatrix.identity());
      newMesh.instanceColor?.setXYZ(i, 1, 1, 1);
    }

    // Dispose old mesh
    this.mesh.dispose();

    // Replace mesh reference
    (this as { mesh: THREE.InstancedMesh }).mesh = newMesh;
    this._capacity = newCapacity;

    // Mark as dirty
    this._dirtyMatrix = true;
    this._dirtyColor = true;
  }

  dispose(): void {
    if (this._disposed) {
      return;
    }

    this.mesh.dispose();
    this._originalScales.clear();
    this._disposed = true;
  }
}

/**
 * Service for managing instanced rendering batches
 */
export class InstancingService implements IInstancingService {
  private _batches: Map<string, InstanceBatch> = new Map();
  private _disposed = false;

  private _checkDisposed(): void {
    if (this._disposed) {
      throw new Error("Cannot operate on disposed InstancingService");
    }
  }

  createBatch(options: InstanceBatchOptions): InstanceBatch {
    this._checkDisposed();

    // Validate options
    if (!options.geometry) {
      throw new Error("Geometry is required for createBatch");
    }
    if (!options.material) {
      throw new Error("Material is required for createBatch");
    }
    if (options.capacity <= 0) {
      throw new Error("Capacity must be positive");
    }

    // Check for duplicate ID
    const id = options.id || "";
    if (id && this._batches.has(id)) {
      throw new Error(`Batch with ID "${id}" already exists`);
    }

    // Create batch
    const batch = new InstanceBatchImpl(options);

    // Store batch
    this._batches.set(batch.id, batch);

    return batch;
  }

  getBatch(id: string): InstanceBatch | undefined {
    this._checkDisposed();
    return this._batches.get(id);
  }

  getBatchIds(): string[] {
    this._checkDisposed();
    return Array.from(this._batches.keys());
  }

  removeBatch(id: string): void {
    this._checkDisposed();

    const batch = this._batches.get(id);
    if (batch) {
      batch.dispose();
      this._batches.delete(id);
    }
  }

  getStats(): InstancingStats {
    let totalInstances = 0;

    for (const batch of this._batches.values()) {
      totalInstances += batch.mesh.count;
    }

    return {
      batchCount: this._batches.size,
      totalInstances,
    };
  }

  dispose(): void {
    if (this._disposed) {
      return;
    }

    // Dispose all batches
    for (const batch of this._batches.values()) {
      batch.dispose();
    }

    this._batches.clear();
    this._disposed = true;
  }
}
