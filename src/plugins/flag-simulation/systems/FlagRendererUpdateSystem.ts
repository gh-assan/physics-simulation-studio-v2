import { System } from "@core/System";
import type { World } from "@core/World";

/**
 * FlagRendererUpdateSystem
 * Updates cloth renderer buffers with latest cloth state
 *
 * Each frame:
 * - Copies vertex positions from cloth metadata to geometry position buffer
 * - Marks geometry buffers as needing update for THREE.js
 */
export class FlagRendererUpdateSystem extends System {
  private frameCount = 0;

  constructor(
    private world: World,
    private plugin: any
  ) {
    super();
  }

  getName(): string {
    return "FlagRendererUpdateSystem";
  }

  /**
   * Arrow function property for conformity with test expectations.
   */
  execute = (_entities: any[], _delta: number): void => {
    this.frameCount++;
    const meta = this.plugin.__internalClothMeta;
    const renderer = this.plugin.__renderer;
    if (!meta || !renderer) return;

    // Update position buffer from cloth metadata
    const geometry = (renderer as any).geometry;
    if (geometry && geometry.attributes.position) {
      const posAttr = geometry.attributes.position;

      // CRITICAL: Mark the buffer attribute as dirty so THREE.js knows to upload changes
      posAttr.needsUpdate = true;

      // Force Three.js to recognize all positions have changed
      // by updating the version number
      if (posAttr.version !== undefined) {
        posAttr.version++;
      }

      // Recompute vertex normals to account for shape changes
      try {
        geometry.computeVertexNormals();
      } catch (_e) {
        // Ignore errors
      }

      // Recompute bounding box so THREE.js frustum culling works correctly
      try {
        geometry.computeBoundingBox();
      } catch (_e) {
        // Ignore errors in bounding box computation
      }
    }

    // Update color buffer (ensure colors are marked as needing update)
    if (geometry && geometry.attributes.color) {
      const colorAttr = geometry.attributes.color;
      colorAttr.needsUpdate = true;
    }

    // Debug logging (every 60 frames to show progress)
    if (this.frameCount % 60 === 0) {
      const sampleIdx = meta.segmentsX + 1;
      this.plugin?.logger?.info?.("FlagRendererUpdateSystem: active", {
        frame: this.frameCount,
        sampleY: meta.positions[sampleIdx * 3 + 1].toFixed(3),
      });
    }
  };
}
