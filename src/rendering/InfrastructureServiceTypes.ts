import type * as THREE from "three";

/**
 * Supported infrastructure modes
 */
export type InfrastructureMode =
  | "studio-default" // Full lighting + grid
  | "minimal" // Grid only
  | "dark" // Low ambient light
  | "outdoor" // Bright directional + ambient
  | "none"; // No infrastructure

/**
 * Supported light types
 */
export type LightType = "directional" | "ambient" | "point" | "hemisphere" | "spot";

/**
 * Vector3 representation for light positioning
 */
export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Shadow configuration for lights
 */
export interface ShadowConfig {
  mapSize?: { width: number; height: number };
  camera?: {
    near?: number;
    far?: number;
    left?: number;
    right?: number;
    top?: number;
    bottom?: number;
  };
  bias?: number;
  normalBias?: number;
}

/**
 * Configuration for a single light
 */
export interface LightConfig {
  type: LightType;
  id: string;
  color: number; // Hex color
  intensity: number;
  position?: Vector3;
  target?: Vector3; // For directional/spot lights
  distance?: number; // For point/spot lights
  decay?: number; // For point/spot lights
  angle?: number; // For spot lights
  penumbra?: number; // For spot lights
  groundColor?: number; // For hemisphere lights
  castShadow?: boolean;
  shadow?: ShadowConfig;
}

/**
 * Grid helper configuration
 */
export interface GridConfig {
  size: number;
  divisions: number;
  colorCenterLine?: number;
  colorGrid?: number;
}

/**
 * Axes helper configuration
 */
export interface AxesConfig {
  size: number;
}

/**
 * Fog configuration
 */
export interface FogConfig {
  color: number;
  near: number;
  far: number;
}

/**
 * Complete infrastructure configuration
 */
export interface InfrastructureConfig {
  lights?: LightConfig[];
  grid?: GridConfig | false;
  axes?: AxesConfig | false;
  fog?: FogConfig | false;
}

/**
 * Service interface for managing scene infrastructure (lights, grid, fog, axes)
 */
export interface IInfrastructureService {
  /**
   * Set the infrastructure mode (preset configuration)
   * @param mode - The mode to set
   */
  setMode(mode: InfrastructureMode): void;

  /**
   * Get the current infrastructure mode
   */
  getCurrentMode(): InfrastructureMode;

  /**
   * Apply a custom configuration (overrides mode-based infrastructure)
   * @param config - The configuration to apply
   */
  applyConfig(config: InfrastructureConfig): void;

  /**
   * Add a light to the scene
   * @param config - Light configuration
   * @throws If light with same ID already exists
   * @throws If light type is unsupported
   */
  addLight(config: LightConfig): void;

  /**
   * Remove a light from the scene
   * @param id - Light ID to remove
   */
  removeLight(id: string): void;

  /**
   * Update an existing light configuration
   * @param config - Updated light configuration
   * @throws If light with ID does not exist
   */
  updateLight(config: LightConfig): void;

  /**
   * Get a light by ID
   * @param id - Light ID
   * @returns The light object, or undefined if not found
   */
  getLight(id: string): THREE.Light | undefined;

  /**
   * Get all light IDs
   */
  getLightIds(): string[];

  /**
   * Set grid helper configuration
   * @param config - Grid configuration or false to remove
   */
  setGrid(config: GridConfig | false): void;

  /**
   * Set axes helper configuration
   * @param config - Axes configuration or false to remove
   */
  setAxes(config: AxesConfig | false): void;

  /**
   * Set fog configuration
   * @param config - Fog configuration or false to remove
   */
  setFog(config: FogConfig | false): void;

  /**
   * Dispose of all infrastructure and clean up resources
   */
  dispose(): void;
}
