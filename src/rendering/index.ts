/**
 * Rendering Module Barrel Export
 *
 * Purpose: Public API for rendering system
 *
 * @module rendering
 */

export { createRenderingContext } from "./createRenderingContext";
export { FrameLoopManager } from "./FrameLoopManager";
export type {
  FrameCallback,
  FrameLoop,
  FrameLoopOptions,
  LoopMetrics,
  Unsubscribe,
} from "./FrameLoopTypes";
export { NullRenderer } from "./NullRenderer";
export { ObjectRegistry } from "./ObjectRegistry";
export type {
  ClearOptions,
  EventHandler,
  IObjectRegistry,
  LifecycleEvent,
  QueryFilter,
  RegistryEntry,
  RegistryHandle,
  TransformUpdate,
  Vector3Like,
} from "./ObjectRegistryTypes";
// Core exports
export { RenderingContext } from "./RenderingContext";
// Types
export type { CameraType, ColorSpaceType, RenderingContextOptions, ToneMappingType } from "./RenderingContextOptions";
export { DEFAULT_RENDERING_OPTIONS } from "./RenderingContextOptions";
// Three.js shim (for consumers that need direct Three.js access)
export * from "./three";
export type * from "./types";
