/**
 * Three.js Version-Controlled Shim
 *
 * Purpose: Centralized Three.js import point for version control and potential swaps.
 * All application code should import from '@rendering/three' instead of 'three' directly.
 *
 * This enables:
 * - Version management (easy upgrades)
 * - Potential renderer swaps in the future
 * - Consistent Three.js usage across the codebase
 * - Better tree-shaking control
 *
 * @module rendering/three
 */

// Core Three.js exports
export {
  // Constants
  ACESFilmicToneMapping,
  AmbientLight,
  AxesHelper,
  BasicShadowMap,
  // Geometry
  BoxGeometry,
  // Attributes
  BufferAttribute,
  BufferGeometry,
  Camera,
  CineonToneMapping,
  Color,
  CylinderGeometry,
  // Lighting
  DirectionalLight,
  DirectionalLightHelper,
  Euler,
  // Helpers
  GridHelper,
  Group,
  HemisphereLight,
  // Instancing
  InstancedMesh,
  Light,
  // Lines
  Line,
  LinearSRGBColorSpace,
  LinearToneMapping,
  LineBasicMaterial,
  LineSegments,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  // Materials
  MeshLambertMaterial,
  MeshPhongMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoToneMapping,
  Object3D,
  OrthographicCamera,
  PCFShadowMap,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Quaternion,
  // Version
  REVISION,
  ReinhardToneMapping,
  Scene,
  SphereGeometry,
  SpotLight,
  SRGBColorSpace,
  // Math
  Vector2,
  Vector3,
  VSMShadowMap,
  WebGLRenderer,
} from "three";

// Controls (from examples/jsm)
export { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// Note: MapControls commented out due to Jest transform issues
// Can be added later when needed
// export { MapControls } from 'three/examples/jsm/controls/MapControls.js';

// Types (for TypeScript)
export type {
  BufferGeometry as BufferGeometryType,
  Camera as CameraType,
  Material as MaterialType,
  Scene as SceneType,
  WebGLRenderer as WebGLRendererType,
} from "three";
