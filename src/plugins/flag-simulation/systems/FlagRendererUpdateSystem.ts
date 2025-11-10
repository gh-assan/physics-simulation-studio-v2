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

    // Debug logging (every 60 frames)
    if (this.frameCount % 60 === 0) {
      // Sample a non-pinned vertex
      const sampleIdx = meta.segmentsX + 1;
      this.plugin?.logger?.info?.("FlagRendererUpdateSystem: update", {
        frame: this.frameCount,
        sampleVertex: sampleIdx,
        posX: meta.positions[sampleIdx * 3],
        posY: meta.positions[sampleIdx * 3 + 1],
        posZ: meta.positions[sampleIdx * 3 + 2],
      });
    }

    // Update position buffer from cloth metadata
    const geometry = (renderer as any).geometry;
    if (geometry && geometry.attributes.position) {
      const posAttr = geometry.attributes.position;
      const positions = posAttr.array as Float32Array;

      // Copy positions from cloth metadata
      positions.set(meta.positions);
      posAttr.needsUpdate = true;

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
  };
}
