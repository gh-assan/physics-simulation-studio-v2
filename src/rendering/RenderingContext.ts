/**
 * RenderingContext - Central Hub for Rendering System
 *
 * Purpose: Coordinate scene, camera, renderer, and Phase 2 rendering services
 *
 * @module rendering/RenderingContext
 */

import type { ILogger } from "@interfaces/ILogger";
import { CameraControlsService } from "./CameraControlsService";
import { DisposalCoordinator } from "./DisposalCoordinator";
import { GeometryPoolManager } from "./GeometryPoolManager";
import { InfrastructureService } from "./InfrastructureService";
import { InstancingService } from "./InstancingService";
import { MaterialPolicyManager } from "./MaterialPolicyManager";
import { NullRenderer } from "./NullRenderer";
import { ObjectRegistry } from "./ObjectRegistry";
import type { ColorSpaceType, RenderingContextOptions, ToneMappingType } from "./RenderingContextOptions";
import { DEFAULT_RENDERING_OPTIONS } from "./RenderingContextOptions";
import { SelectionService } from "./SelectionService";
import {
  ACESFilmicToneMapping,
  BasicShadowMap,
  Camera,
  CineonToneMapping,
  LinearSRGBColorSpace,
  LinearToneMapping,
  NoToneMapping,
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
import { VisualEffectsBus } from "./VisualEffectsBus";

/**
 * Main rendering context coordinating scene, camera, renderer, and all Phase 2 services
 */
export class RenderingContext {
  // Core THREE.js objects (backward compatibility)
  public readonly scene: Scene;
  public readonly camera: Camera;
  public readonly renderer: WebGLRenderer | NullRenderer;

  // Phase 2 service layer
  public readonly materials: MaterialPolicyManager;
  public readonly geometry: GeometryPoolManager;
  public readonly instancing: InstancingService;
  public readonly infrastructure: InfrastructureService;
  public readonly effects: VisualEffectsBus;
  public readonly selection: SelectionService;
  public readonly controls: CameraControlsService;
  public readonly disposal: DisposalCoordinator;
  public readonly registry: ObjectRegistry; // Phase 4.1: Object lifecycle management

  private readonly _logger: ILogger;
  private _isMounted = false;
  private _options: Required<RenderingContextOptions>;
  private _disposed = false;

  /**
   * Create a new RenderingContext
   *
   * @param options Configuration options (logger is required)
   */
  constructor(options: RenderingContextOptions = {}) {
    // Logger is required for service initialization
    if (!options.logger) {
      throw new Error("RenderingContext requires a logger instance");
    }

    this._logger = options.logger;

    // Merge with defaults
    this._options = {
      ...DEFAULT_RENDERING_OPTIONS,
      ...options,
      canvas: options.canvas,
      logger: options.logger,
    } as Required<RenderingContextOptions>;

    // Create core THREE.js objects
    this.scene = new Scene();
    this.camera = this._createCamera();
    this.renderer = this._createRenderer();

    // Apply configuration
    this._applyConfiguration();

    // Initialize Phase 2 services
    this.materials = new MaterialPolicyManager();
    this.geometry = new GeometryPoolManager();
    this.instancing = new InstancingService();
    this.infrastructure = new InfrastructureService(this.scene, "none"); // Default mode
    this.effects = new VisualEffectsBus(this.scene, this._logger);
    this.selection = new SelectionService(this.scene);
    this.controls = new CameraControlsService(this.camera, this._logger);
    this.disposal = new DisposalCoordinator(this._logger);
    this.registry = new ObjectRegistry(); // Phase 4.1: Object lifecycle management

    // Register all services with DisposalCoordinator (LIFO order)
    // Services will be disposed in reverse order
    this.disposal.register("registry", this.registry, "rendering"); // Phase 4.1
    this.disposal.register("materials", this.materials, "rendering");
    this.disposal.register("geometry", this.geometry, "rendering");
    this.disposal.register("instancing", this.instancing, "rendering");
    this.disposal.register("infrastructure", this.infrastructure, "rendering");
    this.disposal.register("effects", this.effects, "rendering");
    this.disposal.register("selection", this.selection, "rendering");
    this.disposal.register("controls", this.controls, "rendering");
    this.disposal.register("renderer", this.renderer, "rendering"); // Last to dispose

    // Mark as mounted if canvas was provided
    if (this._options.canvas) {
      this._isMounted = true;

      // Mount camera controls if enabled and not headless
      if (this._options.enableControls && !this._options.headless && this.renderer instanceof WebGLRenderer) {
        this.controls.mount(this.renderer.domElement);
      }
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

      // Mount camera controls if enabled
      if (this._options.enableControls) {
        this.controls.mount(this.renderer.domElement);
      }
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
   * Dispose of all resources via DisposalCoordinator
   */
  dispose(): void {
    if (this._disposed) {
      return; // Already disposed
    }

    this.unmount();

    // Dispose all services via DisposalCoordinator (LIFO order)
    this.disposal.dispose();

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
