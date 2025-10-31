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
export { GeometryPoolManager } from "./GeometryPoolManager";
export type {
  FactoryRegistrationOptions,
  GeometryFactory,
  GeometryParams,
  GeometryPoolOptions,
  GeometryPoolStats,
  GeometryType,
  IGeometryPoolManager,
} from "./GeometryPoolTypes";
export { InfrastructureService } from "./InfrastructureService";
export type {
  AxesConfig,
  FogConfig,
  GridConfig,
  IInfrastructureService,
  InfrastructureConfig,
  InfrastructureMode,
  LightConfig,
  LightType,
  ShadowConfig,
} from "./InfrastructureServiceTypes";
export { InstancingService } from "./InstancingService";
export type {
  Color,
  IInstancingService,
  InstanceBatch,
  InstanceBatchOptions,
  InstancingStats,
  Quaternion,
  Vector3,
} from "./InstancingServiceTypes";
export { MaterialPolicyManager } from "./MaterialPolicyManager";
export type {
	MaterialCreationOptions,
	MaterialKind,
	MaterialPolicy,
	MaterialRequest,
	PolicyChangeEvent,
	PolicyContext,
} from "./MaterialPolicyTypes";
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
export { DeterministicPalettePolicy } from "./policies/DeterministicPalettePolicy";
// Core exports
export { RenderingContext } from "./RenderingContext";
export { SelectionService } from "./SelectionService";
export type { ISelectionService, SelectionOptions } from "./SelectionServiceTypes";
// Types
export type {
	CameraType,
	ColorSpaceType,
	RenderingContextOptions,
	ToneMappingType,
} from "./RenderingContextOptions";
export { DEFAULT_RENDERING_OPTIONS } from "./RenderingContextOptions";
export { VisualEffectsBus } from "./VisualEffectsBus";
export type {
	EffectHandler,
	EffectPayload,
	IVisualEffectsBus,
	Unsubscribe as EffectUnsubscribe,
} from "./VisualEffectsBusTypes";
// Three.js shim (for consumers that need direct Three.js access)
export * from "./three";
export type * from "./types";
