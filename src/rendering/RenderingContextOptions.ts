/**
 * RenderingContext Configuration Options
 *
 * Purpose: Configuration interface for RenderingContext initialization
 *
 * @module rendering/RenderingContextOptions
 */

import type { ILogger } from "@interfaces/ILogger";
import type { ShadowMapConfig, SizeStrategy } from "./types";

/**
 * Tone mapping options
 */
export type ToneMappingType = "none" | "linear" | "reinhard" | "cineon" | "ACES";

/**
 * Color space options
 */
export type ColorSpaceType = "srgb" | "linear";

/**
 * Camera type options
 */
export type CameraType = "perspective" | "orthographic";

/**
 * Configuration options for RenderingContext
 */
export interface RenderingContextOptions {
  /**
   * Logger instance for all rendering services
   * Required for service initialization
   */
  logger?: ILogger;

  /**
   * Canvas element to render to (optional, can be injected)
   * If not provided and headless=false, will create one
   */
  canvas?: HTMLCanvasElement | OffscreenCanvas;

  /**
   * Size strategy for renderer
   * @default { mode: 'auto', defaultWidth: 1280, defaultHeight: 720 }
   */
  sizeStrategy?: SizeStrategy;

  /**
   * Whether to run in headless mode (no DOM/WebGL)
   * @default false
   */
  headless?: boolean;

  /**
   * Output color space
   * @default 'srgb'
   */
  colorSpace?: ColorSpaceType;

  /**
   * Tone mapping algorithm
   * @default 'ACES'
   */
  toneMapping?: ToneMappingType;

  /**
   * Shadow map configuration
   * @default { enabled: true, type: 'pcfsoft' }
   */
  shadowMap?: ShadowMapConfig;

  /**
   * Camera type to create
   * @default 'perspective'
   */
  cameraType?: CameraType;

  /**
   * Whether to enable camera controls (OrbitControls)
   * @default true
   */
  enableControls?: boolean;

  /**
   * Camera field of view (perspective only)
   * @default 75
   */
  fov?: number;

  /**
   * Camera near clipping plane
   * @default 0.1
   */
  near?: number;

  /**
   * Camera far clipping plane
   * @default 1000
   */
  far?: number;

  /**
   * Initial camera position
   * @default [0, 5, 10]
   */
  cameraPosition?: [number, number, number];

  /**
   * Camera look-at target
   * @default [0, 0, 0]
   */
  cameraTarget?: [number, number, number];
}

/**
 * Default options for RenderingContext
 */
export const DEFAULT_RENDERING_OPTIONS: Required<Omit<RenderingContextOptions, "canvas" | "logger">> = {
  sizeStrategy: { mode: "auto", defaultWidth: 1280, defaultHeight: 720 },
  headless: false,
  colorSpace: "srgb",
  toneMapping: "ACES",
  shadowMap: { enabled: true, type: "pcfsoft" },
  cameraType: "perspective",
  enableControls: true,
  fov: 75,
  near: 0.1,
  far: 1000,
  cameraPosition: [0, 5, 10],
  cameraTarget: [0, 0, 0],
};
