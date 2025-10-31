/**
 * @file CameraControlsServiceTypes.ts
 * @description Type definitions for camera controls management service
 */

import type * as THREE from "three";
import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

/**
 * Camera preset views for common perspectives
 */
export type CameraPreset = "top" | "front" | "side" | "isometric";

/**
 * Configuration options for camera controls behavior
 */
export interface CameraControlsOptions {
  /** Enable zoom controls */
  enableZoom?: boolean;

  /** Enable rotation controls */
  enableRotate?: boolean;

  /** Enable pan controls */
  enablePan?: boolean;

  /** Minimum distance from target */
  minDistance?: number;

  /** Maximum distance from target */
  maxDistance?: number;
}

/**
 * Camera controls service interface
 * Wraps THREE.js OrbitControls with deferred DOM binding and preset management
 */
export interface ICameraControlsService {
  /**
   * Mount controls to a DOM element (headless-safe, deferred binding)
   * @param domElement - HTML element to attach controls to
   * @throws {Error} If already mounted or service disposed
   */
  mount(domElement: HTMLElement): void;

  /**
   * Check if controls are mounted to a DOM element
   */
  isMounted(): boolean;

  /**
   * Get the camera reference
   */
  getCamera(): THREE.Camera;

  /**
   * Get the OrbitControls instance (undefined if not mounted)
   */
  getControls(): OrbitControls | undefined;

  /**
   * Enable camera controls
   * @throws {Error} If controls not mounted or service disposed
   */
  enable(): void;

  /**
   * Disable camera controls
   * @throws {Error} If controls not mounted or service disposed
   */
  disable(): void;

  /**
   * Check if controls are enabled
   */
  isEnabled(): boolean;

  /**
   * Set camera target position
   * @param x - Target X coordinate
   * @param y - Target Y coordinate
   * @param z - Target Z coordinate
   * @throws {Error} If controls not mounted or service disposed
   */
  setTarget(x: number, y: number, z: number): void;

  /**
   * Get current target position (returns copy)
   */
  getTarget(): THREE.Vector3;

  /**
   * Apply camera preset view
   * @param preset - Preset name
   * @param distance - Distance from target (default: 20)
   * @throws {Error} If unknown preset, controls not mounted, or service disposed
   */
  setPreset(preset: CameraPreset, distance?: number): void;

  /**
   * Configure controls options
   * @param options - Partial options to update
   * @throws {Error} If controls not mounted or service disposed
   */
  setOptions(options: CameraControlsOptions): void;

  /**
   * Update controls (call per frame if damping enabled)
   * Safe to call when not mounted or disposed
   */
  update(): void;

  /**
   * Dispose controls and cleanup resources
   * Idempotent - safe to call multiple times
   */
  dispose(): void;
}
