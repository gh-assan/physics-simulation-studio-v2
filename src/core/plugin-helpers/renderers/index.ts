/**
 * Renderer Helpers - Common patterns for entity-mesh renderers
 *
 * This package provides utilities to eliminate boilerplate in renderer implementations:
 * - **BaseRenderer**: Abstract base class with lifecycle management (40-50% code reduction)
 * - **RendererRegistry**: Type-safe ObjectRegistry wrapper (5-10 lines saved per operation)
 * - **Transform utilities**: Pure functions for mesh synchronization (5-10 lines saved per renderer)
 *
 * @example Simple Renderer
 * ```typescript
 * import { BaseRenderer, syncMeshToTransform } from '@core/plugin-helpers/renderers';
 *
 * class PhysicsRenderer extends BaseRenderer {
 *   protected shouldRenderEntity(entity: Entity): boolean {
 *     return entity.hasComponent(Position) && entity.hasComponent(RigidBody);
 *   }
 *
 *   protected createMeshForEntity(entity: Entity): Mesh {
 *     const geom = this.ctx.geometry.acquire('sphere', { radius: 0.5 });
 *     const mat = this.ctx.materials.create({ kind: 'lambert' });
 *     return new Mesh(geom, mat);
 *   }
 *
 *   protected updateMesh(entity: Entity, mesh: Mesh): void {
 *     const pos = entity.getComponent(Position)!;
 *     const rot = entity.getComponent(Rotation);
 *     if (rot) {
 *       syncMeshToTransform(mesh, pos, rot);
 *     } else {
 *       syncMeshToPosition(mesh, pos);
 *     }
 *   }
 * }
 * ```
 *
 * @example Manual Registry Operations
 * ```typescript
 * import { RendererRegistry } from '@core/plugin-helpers/renderers';
 *
 * class CustomRenderer implements IRenderer {
 *   private registry: RendererRegistry;
 *
 *   constructor(ctx: RenderingContext) {
 *     this.registry = new RendererRegistry(ctx.registry);
 *   }
 *
 *   update(scene: Scene) {
 *     // Type-safe, expressive API
 *     if (!this.registry.hasMeshForEntity(entityId)) {
 *       const mesh = createMyMesh();
 *       const handle = this.registry.createMeshForEntity(entityId, mesh);
 *       scene.add(mesh);
 *     }
 *   }
 * }
 * ```
 *
 * @module core/plugin-helpers/renderers
 */

// Base class
export { BaseRenderer } from "./BaseRenderer";

// Registry helper
export { RendererRegistry } from "./RendererRegistry";
// Types
export type { PositionLike, RotationLike } from "./transforms";
// Transform utilities
export {
  syncMeshToPosition,
  syncMeshToRotation,
  syncMeshToScale,
  syncMeshToScaleVector,
  syncMeshToTransform,
} from "./transforms";
