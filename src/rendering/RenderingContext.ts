/**
 * RenderingContext - Central Hub for Rendering System
 *
 * Purpose: Coordinate scene, camera, renderer, and provide mount/unmount lifecycle
 *
 * @module rendering/RenderingContext
 */

import { NullRenderer } from "./NullRenderer";
import type { ColorSpaceType, RenderingContextOptions, ToneMappingType } from "./RenderingContextOptions";
import { DEFAULT_RENDERING_OPTIONS } from "./RenderingContextOptions";
import {
  ACESFilmicToneMapping,
  BasicShadowMap,
  Camera,
  CineonToneMapping,
  LinearSRGBColorSpace,
  LinearToneMapping,
  NoToneMapping,
  OrbitControls,
  OrthographicCamera,
  PCFShadowMap,
  PCFSoftShadowMap,
  PerspectiveCamera,
  ReinhardToneMapping,
  Scene,
  SRGBColorSpace,
  Vector3,
  VSMShadowMap,
  WebGLRenderer,
} from "./three";

/**
 * Main rendering context coordinating scene, camera, and renderer
 */
export class RenderingContext {
  public readonly scene: Scene;
  public readonly camera: Camera;
  public readonly renderer: WebGLRenderer | NullRenderer;
  public readonly controls?: OrbitControls;

  private _isMounted = false;
  private _options: Required<RenderingContextOptions>;
  private _disposed = false;

  /**
   * Create a new RenderingContext
   *
   * @param options Configuration options
   */
  constructor(options: RenderingContextOptions = {}) {
    // Merge with defaults
    this._options = {
      ...DEFAULT_RENDERING_OPTIONS,
      ...options,
      canvas: options.canvas,
    } as Required<RenderingContextOptions>;

    // Create scene
    this.scene = new Scene();

    // Create camera
    this.camera = this._createCamera();

    // Create renderer
    this.renderer = this._createRenderer();

    // Apply configuration
    this._applyConfiguration();

    // Create controls if enabled and not headless
    if (this._options.enableControls && !this._options.headless && this.renderer instanceof WebGLRenderer) {
      this.controls = new OrbitControls(this.camera, this.renderer.domElement);
      this.controls.target.set(...this._options.cameraTarget);
      this.controls.update();
    }

    // Mark as mounted if canvas was provided
    if (this._options.canvas) {
      this._isMounted = true;
    }
  }

  /**
   * Check if context is mounted to a DOM element
   */
  get isMounted(): boolean {
    return this._isMounted;
  }

  /**
   * Mount the renderer to a DOM element (deferred mounting)
   *
   * @param container Container element to append canvas to
   */
  mount(container: HTMLElement): void {
    if (this._disposed) {
      throw new Error("Cannot mount disposed RenderingContext");
    }

    if (this._options.headless) {
      throw new Error("Cannot mount headless RenderingContext");
    }

    if (this._isMounted) {
      return; // Already mounted
    }

    if (this.renderer instanceof WebGLRenderer) {
      container.appendChild(this.renderer.domElement);
      this._isMounted = true;
    }
  }

  /**
   * Unmount the renderer from DOM
   */
  unmount(): void {
    if (!this._isMounted || this._options.headless) {
      return;
    }

    if (this.renderer instanceof WebGLRenderer && this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }

    this._isMounted = false;
  }

  /**
   * Dispose of all resources
   */
  dispose(): void {
    if (this._disposed) {
      return; // Already disposed
    }

    this.unmount();

    if (this.controls) {
      this.controls.dispose();
    }

    this.renderer.dispose();

    // Clear scene
    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }

    this._disposed = true;
  }

  /**
   * Create camera based on options
   */
  private _createCamera(): Camera {
    const { cameraType, fov, near, far, cameraPosition, sizeStrategy } = this._options;

    const width = sizeStrategy.defaultWidth;
    const height = sizeStrategy.defaultHeight;
    const aspect = width / height;

    let camera: Camera;

    if (cameraType === "perspective") {
      camera = new PerspectiveCamera(fov, aspect, near, far);
    } else {
      const frustumSize = 10;
      camera = new OrthographicCamera((frustumSize * aspect) / -2, (frustumSize * aspect) / 2, frustumSize / 2, frustumSize / -2, near, far);
    }

    camera.position.set(...cameraPosition);
    camera.lookAt(new Vector3(...this._options.cameraTarget));

    return camera;
  }

  /**
   * Create renderer based on options
   */
  private _createRenderer(): WebGLRenderer | NullRenderer {
    const { headless, canvas, sizeStrategy } = this._options;

    if (headless) {
      const renderer = new NullRenderer();
      renderer.setSize(sizeStrategy.defaultWidth, sizeStrategy.defaultHeight);
      return renderer;
    }

    const renderer = new WebGLRenderer({
      canvas: canvas as HTMLCanvasElement | undefined,
      antialias: true,
    });

    renderer.setSize(sizeStrategy.defaultWidth, sizeStrategy.defaultHeight);

    return renderer;
  }

  /**
   * Apply configuration to renderer
   */
  private _applyConfiguration(): void {
    const { colorSpace, toneMapping, shadowMap } = this._options;

    // Apply color space (both renderers support this)
    this.renderer.outputColorSpace = this._mapColorSpace(colorSpace);

    // Apply tone mapping (both renderers support this)
    this.renderer.toneMapping = this._mapToneMapping(toneMapping);

    // Apply shadow map (only if renderer has shadowMap property)
    if (this.renderer.shadowMap) {
      this.renderer.shadowMap.enabled = shadowMap.enabled;
      if (shadowMap.enabled && this.renderer instanceof WebGLRenderer) {
        this.renderer.shadowMap.type = this._mapShadowMapType(shadowMap.type);
      }
    }
  }

  /**
   * Map color space string to Three.js constant
   */
  private _mapColorSpace(colorSpace: ColorSpaceType): string {
    switch (colorSpace) {
      case "srgb":
        return SRGBColorSpace;
      case "linear":
        return LinearSRGBColorSpace;
      default:
        return SRGBColorSpace;
    }
  }

  /**
   * Map tone mapping string to Three.js constant
   */
  private _mapToneMapping(toneMapping: ToneMappingType) {
    switch (toneMapping) {
      case "none":
        return NoToneMapping;
      case "linear":
        return LinearToneMapping;
      case "reinhard":
        return ReinhardToneMapping;
      case "cineon":
        return CineonToneMapping;
      case "ACES":
        return ACESFilmicToneMapping;
      default:
        return ACESFilmicToneMapping;
    }
  }

  /**
   * Map shadow map type string to Three.js constant
   */
  private _mapShadowMapType(type: string) {
    switch (type) {
      case "basic":
        return BasicShadowMap;
      case "pcf":
        return PCFShadowMap;
      case "pcfsoft":
        return PCFSoftShadowMap;
      case "vsm":
        return VSMShadowMap;
      default:
        return PCFSoftShadowMap;
    }
  }
}
