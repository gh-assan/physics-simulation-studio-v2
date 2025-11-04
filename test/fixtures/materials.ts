/**
 * Test Material Fixtures
 *
 * Pre-configured THREE.js material factories for testing.
 * Eliminates repetitive material creation boilerplate across rendering tests.
 *
 * Usage:
 * ```typescript
 * const mat = TestMaterials.basic(0xff0000);
 * const standard = TestMaterials.standard({ roughness: 0.5 });
 * ```
 */
import * as THREE from "three";

export const TestMaterials = {
  /**
   * Create a basic material (unlit, fast)
   */
  basic: (color = 0xffffff): THREE.MeshBasicMaterial => {
    return new THREE.MeshBasicMaterial({ color });
  },

  /**
   * Create a basic material with custom options
   */
  basicCustom: (options: THREE.MeshBasicMaterialParameters): THREE.MeshBasicMaterial => {
    return new THREE.MeshBasicMaterial(options);
  },

  /**
   * Create a Lambert material (diffuse lighting)
   */
  lambert: (color = 0xffffff): THREE.MeshLambertMaterial => {
    return new THREE.MeshLambertMaterial({ color });
  },

  /**
   * Create a Phong material (specular highlights)
   */
  phong: (color = 0xffffff, shininess = 30): THREE.MeshPhongMaterial => {
    return new THREE.MeshPhongMaterial({ color, shininess });
  },

  /**
   * Create a standard PBR material
   */
  standard: (options?: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => {
    return new THREE.MeshStandardMaterial(options || { color: 0xffffff });
  },

  /**
   * Create a standard material with common PBR settings
   */
  standardPBR: (color = 0xffffff, roughness = 0.5, metalness = 0.0): THREE.MeshStandardMaterial => {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness });
  },

  /**
   * Create a wireframe material
   */
  wireframe: (color = 0x00ff00): THREE.MeshBasicMaterial => {
    return new THREE.MeshBasicMaterial({ color, wireframe: true });
  },

  /**
   * Create a transparent material
   */
  transparent: (color = 0xffffff, opacity = 0.5): THREE.MeshBasicMaterial => {
    return new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
    });
  },

  /**
   * Common material colors for testing
   */
  colors: {
    red: 0xff0000,
    green: 0x00ff00,
    blue: 0x0000ff,
    white: 0xffffff,
    black: 0x000000,
    yellow: 0xffff00,
    cyan: 0x00ffff,
    magenta: 0xff00ff,
    orange: 0xff8800,
    purple: 0x8800ff,
  },

  /**
   * Dispose a single material
   */
  dispose: (material: THREE.Material): void => {
    material.dispose();
  },

  /**
   * Dispose multiple materials at once
   */
  disposeAll: (...materials: THREE.Material[]): void => {
    materials.forEach((m) => m.dispose());
  },
};
