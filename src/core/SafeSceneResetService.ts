import * as THREE from 'three';

/**
 * SafeSceneResetService
 * Responsibility: Clear dynamic simulation objects while preserving or recreating infrastructure
 * (lights, grid helper). Acts idempotently: if infrastructure missing, it recreates it.
 */
export class SafeSceneResetService {
  private INFRA_TYPES = new Set(['AmbientLight', 'DirectionalLight', 'GridHelper']);

  /** Return summary after reset for potential diagnostics */
  public reset(scene: THREE.Scene): { removed: number; infraCount: number } {
    let removed = 0;
    // Identify infrastructure nodes; remove everything else
    const keep: THREE.Object3D[] = [];
    scene.children.forEach(obj => {
      if (this.INFRA_TYPES.has(obj.type)) {
        keep.push(obj);
      } else {
        removed++;
      }
    });
    // Replace children array with only kept infrastructure (Three.js doesn't expose direct setter; remove individually)
    const toRemove = scene.children.filter(c => !this.INFRA_TYPES.has(c.type));
    toRemove.forEach(obj => scene.remove(obj));

    // Ensure required infrastructure objects exist (recreate if absent)
    if (!keep.find(o => o.type === 'AmbientLight')) {
      const ambient = new THREE.AmbientLight(0xffffff, 0.6);
      scene.add(ambient);
      keep.push(ambient);
    }
    if (!keep.find(o => o.type === 'DirectionalLight')) {
      const dir = new THREE.DirectionalLight(0xffffff, 0.8);
      dir.position.set(50, 50, 50);
      scene.add(dir);
      keep.push(dir);
    }
    if (!keep.find(o => o.type === 'GridHelper')) {
      const grid = new THREE.GridHelper(20, 20, 0x444444, 0x444444);
      scene.add(grid);
      keep.push(grid);
    }
    return { removed, infraCount: keep.length };
  }
}
