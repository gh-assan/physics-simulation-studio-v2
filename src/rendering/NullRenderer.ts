/**
 * NullRenderer - Headless Renderer Mock
 *
 * Purpose: Enable rendering tests without DOM/WebGL context.
 * Prevents "Cannot access 'window'" errors in headless environments (CI, tests).
 *
 * This is a minimal implementation that satisfies the WebGLRenderer interface
 * but performs no actual rendering operations.
 *
 * @module rendering/NullRenderer
 */

import type { Camera, Scene } from "three";

/**
 * Minimal mock of HTMLCanvasElement for headless environments
 */
class NullCanvas {
  width = 1280;
  height = 720;
  style = {};

  getContext() {
    return null;
  }

  addEventListener() {
    // no-op
  }

  removeEventListener() {
    // no-op
  }
}

/**
 * Headless renderer that mimics WebGLRenderer interface without DOM/WebGL
 */
export class NullRenderer {
  private _domElement: NullCanvas;
  private _width = 1280;
  private _height = 720;
  private _pixelRatio = 1;

  // Shadow map configuration (no-op but maintains API compatibility)
  shadowMap = {
    enabled: false,
    type: 0,
    autoUpdate: true,
    needsUpdate: false,
  };

  // Tone mapping (no-op but maintains API compatibility)
  toneMapping = 0;
  toneMappingExposure = 1;

  // Output color space (no-op but maintains API compatibility)
  outputColorSpace = "srgb";

  constructor() {
    this._domElement = new NullCanvas();
  }

  /**
   * Minimal DOM element mock (not actual DOM)
   */
  get domElement(): HTMLCanvasElement {
    return this._domElement as unknown as HTMLCanvasElement;
  }

  /**
   * No-op render call
   */
  render(_scene: Scene, _camera: Camera): void {
    // Intentionally empty - no actual rendering
  }

  /**
   * Update renderer size
   */
  setSize(width: number, height: number, _updateStyle?: boolean): void {
    this._width = width;
    this._height = height;
    this._domElement.width = width;
    this._domElement.height = height;
  }

  /**
   * Get current renderer size
   */
  getSize(target: { width: number; height: number }): { width: number; height: number } {
    target.width = this._width;
    target.height = this._height;
    return target;
  }

  /**
   * Set pixel ratio (no-op but maintains API compatibility)
   */
  setPixelRatio(pixelRatio: number): void {
    this._pixelRatio = pixelRatio;
  }

  /**
   * Get pixel ratio
   */
  getPixelRatio(): number {
    return this._pixelRatio;
  }

  /**
   * Set viewport (no-op but maintains API compatibility)
   */
  setViewport(_x: number, _y: number, _width: number, _height: number): void {
    // Intentionally empty
  }

  /**
   * Set scissor test (no-op but maintains API compatibility)
   */
  setScissorTest(_enable: boolean): void {
    // Intentionally empty
  }

  /**
   * Set clear color (no-op but maintains API compatibility)
   */
  setClearColor(_color: number | string, _alpha?: number): void {
    // Intentionally empty
  }

  /**
   * Clear buffers (no-op but maintains API compatibility)
   */
  clear(_color?: boolean, _depth?: boolean, _stencil?: boolean): void {
    // Intentionally empty
  }

  /**
   * Dispose renderer resources (no-op but maintains API compatibility)
   */
  dispose(): void {
    // Intentionally empty - no resources to clean up
  }
}
