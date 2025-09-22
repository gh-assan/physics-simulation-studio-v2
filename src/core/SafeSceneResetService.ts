import * as THREE from 'three';

/**
 * SafeSceneResetService
 * Responsibility: Clear dynamic simulation objects while preserving or recreating infrastructure
 * (lights, grid helper). Acts idempotently: if infrastructure missing, it recreates it.
 */
export class SafeSceneResetService {
  private INFRA_TYPES = new Set(['AmbientLight', 'DirectionalLight', 'GridHelper']);

  /** Return summary after reset for potential diagnostics */
  public reset(scene: THREE.Scene): { removed: number; infraCount: number; skippedInfra: boolean } {
    let removed = 0;

    const hasAdd = typeof (scene as any).add === 'function';
    const hasRemove = typeof (scene as any).remove === 'function';

    // If we can't remove, we cannot safely mutate; perform count only.
    if (!hasRemove) {
      const children: any[] = (scene as any).children || [];
      children.forEach(obj => {
        if (!this.INFRA_TYPES.has(obj?.type)) removed++;
      });
      return { removed, infraCount: 0, skippedInfra: true };
    }

    // Identify infrastructure nodes; remove everything else
    const keep: THREE.Object3D[] = [];
    (scene.children || []).forEach((obj: any) => {
      if (this.INFRA_TYPES.has(obj.type)) {
        keep.push(obj);
      } else {
        removed++;
      }
    });
    const toRemove = (scene.children || []).filter((c: any) => !this.INFRA_TYPES.has(c.type));
    toRemove.forEach((obj: any) => (scene as any).remove(obj));

    // If we lack add(), we stop here – dynamic objects removed, infra untouched.
    if (!hasAdd) {
      return { removed, infraCount: keep.length, skippedInfra: true };
    }

    // Ensure required infrastructure objects exist (recreate if absent)
    if (!keep.find(o => o.type === 'AmbientLight')) {
      const ambient = new THREE.AmbientLight(0xffffff, 0.6);
      (scene as any).add(ambient);
      keep.push(ambient);
    }
    if (!keep.find(o => o.type === 'DirectionalLight')) {
      const dir = new THREE.DirectionalLight(0xffffff, 0.8);
      dir.position.set(50, 50, 50);
      (scene as any).add(dir);
      keep.push(dir);
    }
    if (!keep.find(o => o.type === 'GridHelper')) {
      const grid = new THREE.GridHelper(20, 20, 0x444444, 0x444444);
      (scene as any).add(grid);
      keep.push(grid);
    }
    return { removed, infraCount: keep.length, skippedInfra: false };
  }
}
