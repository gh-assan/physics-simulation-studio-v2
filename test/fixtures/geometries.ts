/**
 * Test Geometry Fixtures
 *
 * Pre-configured THREE.js geometry factories for testing.
 * Eliminates repetitive geometry creation boilerplate across rendering tests.
 *
 * Usage:
 * ```typescript
 * const box = TestGeometries.box();
 * const sphere = TestGeometries.sphere(1.5);
 * ```
 */
import * as THREE from "three";

export const TestGeometries = {
  /**
   * Create a box geometry with equal dimensions
   */
  box: (size = 1): THREE.BoxGeometry => {
    return new THREE.BoxGeometry(size, size, size);
  },

  /**
   * Create a box geometry with custom dimensions
   */
  boxCustom: (width: number, height: number, depth: number): THREE.BoxGeometry => {
    return new THREE.BoxGeometry(width, height, depth);
  },

  /**
   * Create a sphere geometry
   */
  sphere: (radius = 0.5, segments = 16): THREE.SphereGeometry => {
    return new THREE.SphereGeometry(radius, segments, segments);
  },

  /**
   * Create a high-detail sphere (32 segments)
   */
  sphereHD: (radius = 0.5): THREE.SphereGeometry => {
    return new THREE.SphereGeometry(radius, 32, 32);
  },

  /**
   * Create a cylinder geometry
   */
  cylinder: (radius = 0.5, height = 2, segments = 16): THREE.CylinderGeometry => {
    return new THREE.CylinderGeometry(radius, radius, height, segments);
  },

  /**
   * Create a cone geometry
   */
  cone: (radius = 0.5, height = 1, segments = 16): THREE.ConeGeometry => {
    return new THREE.ConeGeometry(radius, height, segments);
  },

  /**
   * Create a plane geometry
   */
  plane: (size = 10, segments = 1): THREE.PlaneGeometry => {
    return new THREE.PlaneGeometry(size, size, segments, segments);
  },

  /**
   * Create a torus geometry
   */
  torus: (radius = 1, tube = 0.4, segments = 16): THREE.TorusGeometry => {
    return new THREE.TorusGeometry(radius, tube, segments, segments);
  },

  /**
   * Dispose a single geometry
   */
  dispose: (geometry: THREE.BufferGeometry): void => {
    geometry.dispose();
  },

  /**
   * Dispose multiple geometries at once
   */
  disposeAll: (...geometries: THREE.BufferGeometry[]): void => {
    geometries.forEach((g) => g.dispose());
  },
};
