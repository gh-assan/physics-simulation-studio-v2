import { System } from "@core/System";
import type { World } from "@core/World";
import type { FlagClothRenderer } from "../renderers/FlagClothRenderer";

/**
 * FlagRendererUpdateSystem
 * Updates cloth renderer buffers with latest cloth state
 *
 * Each frame:
 * - Copies vertex positions from cloth metadata to geometry position buffer
 * - Marks geometry buffers as needing update for THREE.js
 */
export class FlagRendererUpdateSystem extends System {
  constructor(
    private world: World,
    private plugin: any,
    private renderer: FlagClothRenderer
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
    const meta = this.plugin.__internalClothMeta;
    if (!meta || !this.renderer) return;

    // Update position buffer from cloth metadata
    const geometry = (this.renderer as any).geometry;
    if (geometry && geometry.attributes.position) {
      const posAttr = geometry.attributes.position;
      const positions = posAttr.array as Float32Array;

      // Copy positions from cloth metadata
      positions.set(meta.positions);
      posAttr.needsUpdate = true;
    }

    // Update color buffer (ensure colors are marked as needing update)
    if (geometry && geometry.attributes.color) {
      const colorAttr = geometry.attributes.color;
      colorAttr.needsUpdate = true;
    }
  };
}
