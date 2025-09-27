/**
 * SafeSceneResetService (framework-agnostic)
 * Responsibility: Clear dynamic simulation objects while preserving infrastructure objects.
 * It delegates infrastructure (re)creation to a provided callback so it no longer imports three.js directly.
 */
import { ISceneResetService } from "@interfaces/ISceneResetService";

export class SafeSceneResetService implements ISceneResetService {
  private INFRA_TYPES = new Set([
    "AmbientLight",
    "DirectionalLight",
    "GridHelper",
  ]);

  /**
   * Reset the scene by removing dynamic (non-infrastructure) children. Optionally ensure infra via callback.
   * @param scene Any object with a children[] array and optional add/remove functions (duck-typed).
   * @param ensureInfrastructure Callback invoked AFTER removals if add() is available and infra recreation desired.
   */
  public reset(
    scene: {
      children?: any[];
      add?: (...objs: any[]) => void;
      remove?: (obj: any) => void;
    },
    ensureInfrastructure?: () => { added: number; total: number },
  ): { removed: number; infraCount: number; skippedInfra: boolean } {
    let removed = 0;
    const children: any[] = scene.children || [];
    const hasAdd = typeof scene.add === "function";
    const hasRemove = typeof scene.remove === "function";

    if (!hasRemove) {
      // Read-only mode: count would-be removed objects.
      children.forEach((obj) => {
        if (!this.INFRA_TYPES.has(obj?.type)) removed++;
      });
      return { removed, infraCount: 0, skippedInfra: true };
    }

    // Collect non-infra objects to remove
    const toRemove = children.filter((c) => !this.INFRA_TYPES.has(c?.type));
    toRemove.forEach((obj) => {
      try {
        scene.remove!(obj);
        removed++;
      } catch {
        /* ignore */
      }
    });

    // If we cannot add new objects, we skip infra recreation entirely.
    if (!hasAdd) {
      const infraCount = (scene.children || []).filter((c) =>
        this.INFRA_TYPES.has(c?.type),
      ).length;
      return { removed, infraCount, skippedInfra: true };
    }

    // Delegate infra assurance if callback provided.
    let infraCount: number;
    if (ensureInfrastructure) {
      try {
        const result = ensureInfrastructure();
        infraCount = result.total;
      } catch {
        // Fallback: count existing infra only.
        infraCount = (scene.children || []).filter((c) =>
          this.INFRA_TYPES.has(c?.type),
        ).length;
      }
    } else {
      infraCount = (scene.children || []).filter((c) =>
        this.INFRA_TYPES.has(c?.type),
      ).length;
    }

    return { removed, infraCount, skippedInfra: !ensureInfrastructure };
  }
}
