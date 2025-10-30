/**
 * Shared Rendering Types
 *
 * Purpose: Common interfaces and types for the rendering system
 *
 * @module rendering/types
 */

import type { BufferGeometry, CameraType as Camera, Material, Object3D, Scene } from "./three";

/**
 * Size configuration for renderer
 */
export interface Size {
  width: number;
  height: number;
}

/**
 * Size strategy for renderer initialization
 */
export interface SizeStrategy {
  mode: "auto" | "fixed";
  defaultWidth: number;
  defaultHeight: number;
}

/**
 * Shadow map configuration
 */
export interface ShadowMapConfig {
  enabled: boolean;
  type: "basic" | "pcf" | "pcfsoft";
}

/**
 * Position in 3D space
 */
export interface Vector3Like {
  x: number;
  y: number;
  z: number;
}

/**
 * Rotation as quaternion
 */
export interface QuaternionLike {
  x: number;
  y: number;
  z: number;
  w: number;
}

/**
 * Rotation as Euler angles
 */
export interface EulerLike {
  x: number;
  y: number;
  z: number;
  order?: "XYZ" | "YXZ" | "ZXY" | "ZYX" | "YZX" | "XZY";
}

/**
 * Transform (position + rotation)
 */
export interface Transform {
  position?: Vector3Like;
  rotation?: EulerLike | QuaternionLike;
}

/**
 * Unsubscribe function for event listeners
 */
export type Unsubscribe = () => void;

/**
 * Generic renderer interface (WebGL or Null)
 */
export interface IRenderer {
  readonly domElement: HTMLCanvasElement;
  shadowMap: {
    enabled: boolean;
    type: number;
  };
  toneMapping: number;
  outputColorSpace: string;

  render(scene: Scene, camera: Camera): void;
  setSize(width: number, height: number, updateStyle?: boolean): void;
  getSize(target: { width: number; height: number }): { width: number; height: number };
  setPixelRatio(pixelRatio: number): void;
  getPixelRatio(): number;
  setClearColor(color: number | string, alpha?: number): void;
  dispose(): void;
}

/**
 * Registry entry metadata
 */
export interface RegistryEntry {
  id: string;
  object: Object3D;
  tags?: string[];
  layer?: number;
  meta?: Record<string, unknown>;
}

/**
 * Registry handle for object manipulation
 */
export interface RegistryHandle {
  readonly id: string;
  update(transform: Transform): void;
  setVisibility(visible: boolean): void;
  addTag(tag: string): void;
  removeTag(tag: string): void;
  dispose(): void;
}

/**
 * Registry query filter
 */
export interface RegistryQuery {
  tag?: string;
  layer?: number;
  predicate?: (entry: RegistryEntry) => boolean;
}

/**
 * Material request for policy-based creation
 */
export interface MaterialRequest {
  kind: "basic" | "lambert" | "phong" | "standard" | "physical";
  colorHint?: number | string;
  emissive?: number;
  emissiveIntensity?: number;
  metalness?: number;
  roughness?: number;
  transparent?: boolean;
  opacity?: number;
  userData?: Record<string, unknown>;
}

/**
 * Material creation context
 */
export interface MaterialContext {
  entityId?: string;
  [key: string]: unknown;
}

/**
 * Material policy interface
 */
export interface MaterialPolicy {
  readonly name: string;
  create(request: MaterialRequest, context: MaterialContext): Material;
  clone(material: Material): Material;
  dispose(material: Material): void;
}

/**
 * Frame metrics for debugging
 */
export interface FrameMetrics {
  fps: number;
  frameTime: number;
  droppedFrames: number;
}

/**
 * Frame loop options
 */
export interface FrameLoopOptions {
  fpsHint?: number;
  fixedStep?: number;
  maxDelta?: number;
}

/**
 * Frame loop callback
 */
export type FrameCallback = (deltaTime: number, elapsed: number) => void;

/**
 * Geometry pool stats
 */
export interface GeometryPoolStats {
  [key: string]: {
    active: number;
    pooled: number;
  };
}

/**
 * Geometry factory function
 */
export type GeometryFactory = (params: any) => BufferGeometry;

/**
 * Disposal tracker for cleanup coordination
 */
export interface DisposalTracker {
  track(resource: { dispose(): void }, category?: string): void;
  disposeAll(category?: string): void;
}
