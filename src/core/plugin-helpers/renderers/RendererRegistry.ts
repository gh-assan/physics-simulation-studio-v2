import type { ObjectRegistry } from "@rendering/ObjectRegistry";
import type { RegistryHandle } from "@rendering/ObjectRegistryTypes";
import type { Mesh } from "@rendering/three";

/**
 * RendererRegistry - Type-safe wrapper for ObjectRegistry operations
 *
 * Provides expressive, type-safe methods for common registry operations
 * in renderers. Eliminates repetitive registry code and type casting.
 *
 * @example
 * ```typescript
 * class MyRenderer implements IRenderer {
 *   private registry: RendererRegistry;
 *
 *   constructor(ctx: RenderingContext) {
 *     this.registry = new RendererRegistry(ctx.registry);
 *   }
 *
 *   update(scene: Scene) {
 *     const mesh = this.registry.findMeshForEntity(entityId);
 *     if (!mesh) {
 *       const newMesh = createMesh();
 *       this.registry.createMeshForEntity(entityId, newMesh);
 *       scene.add(newMesh);
 *     }
 *   }
 * }
 * ```
 */
export class RendererRegistry {
  constructor(private registry: ObjectRegistry) {}

  /**
   * Find mesh registered for an entity.
   * Returns null if no mesh exists.
   *
   * @param entityId - Entity ID to lookup
   * @returns Mesh if found, null otherwise
   *
   * @example
   * ```typescript
   * const mesh = this.registry.findMeshForEntity('entity-123');
   * if (mesh) {
   *   mesh.position.set(x, y, z);
   * }
   * ```
   */
  findMeshForEntity(entityId: string): Mesh | null {
    const object = this.registry.get(entityId);
    return (object as Mesh) ?? null;
  }

  /**
   * Check if entity has registered mesh.
   *
   * @param entityId - Entity ID to check
   * @returns true if mesh exists, false otherwise
   *
   * @example
   * ```typescript
   * if (!this.registry.hasMeshForEntity(entityId)) {
   *   // Create new mesh
   * }
   * ```
   */
  hasMeshForEntity(entityId: string): boolean {
    return this.registry.has(entityId);
  }

  /**
   * Create and register mesh for entity.
   * Returns registry handle for cleanup.
   *
   * @param entityId - Entity ID to associate with mesh
   * @param mesh - Three.js mesh to register
   * @returns Registry handle for disposal
   *
   * @example
   * ```typescript
   * const mesh = new Mesh(geometry, material);
   * const handle = this.registry.createMeshForEntity(entityId, mesh);
   * scene.add(mesh);
   * ```
   */
  createMeshForEntity(entityId: string, mesh: Mesh): RegistryHandle {
    return this.registry.create({ id: entityId, object: mesh });
  }

  /**
   * Remove and dispose mesh for entity.
   * Safe to call even if entity has no mesh.
   *
   * @param entityId - Entity ID whose mesh to remove
   *
   * @example
   * ```typescript
   * // Clean up when entity removed
   * this.registry.removeMeshForEntity(entityId);
   * ```
   */
  removeMeshForEntity(entityId: string): void {
    this.registry.remove(entityId);
  }

  /**
   * Get all registered meshes with their source entity IDs.
   * Useful for cleanup and debugging.
   *
   * Note: This is a placeholder for future enhancement.
   * ObjectRegistry doesn't currently expose iteration API.
   * For now, renderers should track meshes in their own Map.
   *
   * @returns Array of mesh-entityId pairs
   */
  getAllMeshesWithSources(): Array<{ mesh: Mesh; entityId: string }> {
    const results: Array<{ mesh: Mesh; entityId: string }> = [];
    // TODO: Implement when ObjectRegistry exposes iteration API
    // For now, this is a placeholder
    return results;
  }
}
