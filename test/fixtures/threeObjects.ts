/**
 * Test THREE.js Object Fixtures
 *
 * Pre-configured THREE.js object factories for testing.
 * Provides quick creation of common 3D objects with sensible defaults.
 *
 * Usage:
 * ```typescript
 * const mesh = TestThreeObjects.mesh();
 * const group = TestThreeObjects.group([mesh]);
 * const instanced = TestThreeObjects.instancedMesh(geometry, material, 100);
 * ```
 */
import * as THREE from "three";
import { TestGeometries } from "./geometries";
import { TestMaterials } from "./materials";

export const TestThreeObjects = {
  /**
   * Create a basic mesh with default geometry and material
   */
  mesh: (options?: { geometry?: THREE.BufferGeometry; material?: THREE.Material; position?: { x: number; y: number; z: number } }): THREE.Mesh => {
    const geometry = options?.geometry || TestGeometries.box(1);
    const material = options?.material || TestMaterials.basic();
    const mesh = new THREE.Mesh(geometry, material);

    if (options?.position) {
      mesh.position.set(options.position.x, options.position.y, options.position.z);
    }

    return mesh;
  },

  /**
   * Create a group with optional children
   */
  group: (children: THREE.Object3D[] = []): THREE.Group => {
    const group = new THREE.Group();
    children.forEach((child) => group.add(child));
    return group;
  },

  /**
   * Create an instanced mesh
   */
  instancedMesh: (geometry: THREE.BufferGeometry, material: THREE.Material, count: number): THREE.InstancedMesh => {
    return new THREE.InstancedMesh(geometry, material, count);
  },

  /**
   * Create a line
   */
  line: (points: THREE.Vector3[], color = 0xffffff): THREE.Line => {
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color });
    return new THREE.Line(geometry, material);
  },

  /**
   * Create a simple line from two points
   */
  lineSimple: (start: { x: number; y: number; z: number }, end: { x: number; y: number; z: number }, color = 0xffffff): THREE.Line => {
    const points = [new THREE.Vector3(start.x, start.y, start.z), new THREE.Vector3(end.x, end.y, end.z)];
    return TestThreeObjects.line(points, color);
  },

  /**
   * Create a sprite
   */
  sprite: (color = 0xffffff, scale = 1): THREE.Sprite => {
    const material = new THREE.SpriteMaterial({ color });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(scale, scale, 1);
    return sprite;
  },

  /**
   * Create a light (point light by default)
   */
  light: (color = 0xffffff, intensity = 1): THREE.PointLight => {
    return new THREE.PointLight(color, intensity);
  },

  /**
   * Create a scene with basic setup
   */
  scene: (options?: { addLight?: boolean; backgroundColor?: number }): THREE.Scene => {
    const scene = new THREE.Scene();

    if (options?.backgroundColor !== undefined) {
      scene.background = new THREE.Color(options.backgroundColor);
    }

    if (options?.addLight) {
      const light = new THREE.PointLight(0xffffff, 1);
      light.position.set(10, 10, 10);
      scene.add(light);
    }

    return scene;
  },

  /**
   * Create a camera (perspective by default)
   */
  camera: (options?: { fov?: number; aspect?: number; near?: number; far?: number }): THREE.PerspectiveCamera => {
    return new THREE.PerspectiveCamera(options?.fov || 75, options?.aspect || 1, options?.near || 0.1, options?.far || 1000);
  },

  /**
   * Dispose an object and all its resources
   */
  dispose: (object: THREE.Object3D): void => {
    if (object instanceof THREE.Mesh) {
      object.geometry?.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) {
          object.material.forEach((m) => m.dispose());
        } else {
          object.material.dispose();
        }
      }
    } else if (object instanceof THREE.Line) {
      object.geometry?.dispose();
      if (object.material) {
        (object.material as THREE.Material).dispose();
      }
    } else if (object instanceof THREE.Sprite) {
      object.material?.dispose();
    }
  },

  /**
   * Recursively dispose an object tree
   */
  disposeRecursive: (object: THREE.Object3D): void => {
    object.traverse((child) => {
      TestThreeObjects.dispose(child);
    });
  },
};
