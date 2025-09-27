import { IGraphicsManager } from "../interfaces/IGraphicsManager";
import { IVisualEffectsSystem } from "../interfaces/IVisualEffectsSystem";

/**
 * VisualEffectsSystem
 * Owns transient visual effect state (currently collision flashes) so GraphicsManager stays focused
 * on rendering primitives & scene infrastructure.
 */
export class VisualEffectsSystem implements IVisualEffectsSystem {
  private readonly graphics: Pick<IGraphicsManager, "getMesh">;
  // id -> frames remaining (2 means visible for current + next frame)
  private collisionFlash: Map<string, number> = new Map();
  private pending: Set<string> = new Set();

  constructor(graphics: Pick<IGraphicsManager, "getMesh">) {
    this.graphics = graphics;
  }

  flashCollision(ids: string[]): void {
    ids.forEach((id) => {
      const mesh = this.graphics.getMesh(id);
      if (!mesh) {
        this.pending.add(id);
        return;
      }
      (mesh.userData ||= {}).__collisionFlash = true;
      this.collisionFlash.set(id, 2);
    });
  }

  update(): void {
    // Decay existing flash durations
    for (const [id, frames] of [...this.collisionFlash.entries()]) {
      const next = frames - 1;
      if (next <= 0) {
        const mesh = this.graphics.getMesh(id);
        if (mesh && mesh.userData) {
          delete mesh.userData.__collisionFlash;
        }
        this.collisionFlash.delete(id);
      } else {
        this.collisionFlash.set(id, next);
      }
    }
    // Apply pending once meshes appear
    if (this.pending.size) {
      [...this.pending].forEach((id) => {
        const mesh = this.graphics.getMesh(id);
        if (mesh) {
          (mesh.userData ||= {}).__collisionFlash = true;
          this.collisionFlash.set(id, 2);
          this.pending.delete(id);
        }
      });
    }
  }
}
