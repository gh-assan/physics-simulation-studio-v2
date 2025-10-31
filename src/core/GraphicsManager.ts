import { NullRenderer } from "@rendering/NullRenderer";
import type { RenderingContext } from "@rendering/RenderingContext";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { IGraphicsManager } from "../interfaces/IGraphicsManager";
import { AppearancePolicy, InfrastructureMode, LightConfig, MeshObserver } from "../interfaces/LightConfig";
import { getLogger } from "./SharedLogger";

/**
 * Options for constructing GraphicsManager
 * @since Phase 3.B.1
 */
export interface GraphicsManagerOptions {
  /**
   * Optional RenderingContext to use for scene/camera/renderer/services.
   * If provided, GraphicsManager will use the provided context and its services
   * instead of creating its own instances (modern mode).
   * If omitted, GraphicsManager creates its own scene/camera/renderer (legacy mode).
   */
  renderingContext?: RenderingContext;
}

// Internal helper types to avoid any-casts while interacting with optional renderer / shadow props
type RendererExt = THREE.WebGLRenderer & {
  // Use loose typing (unknown) then cast when assigning to avoid any-casts while satisfying guard logic.
  outputColorSpace?: unknown;
  toneMapping?: unknown;
  toneMappingExposure?: number;
};
type ShadowCameraExt = THREE.OrthographicCamera & {
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
};

export class GraphicsManager implements IGraphicsManager {
  // RenderingContext integration (Phase 3.B.1)
  private _renderingContext?: RenderingContext;

  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private renderer: THREE.WebGLRenderer;
  private cameraControls!: OrbitControls;
  private meshes: Map<string, THREE.Mesh> = new Map();
  private highlightedId: string | null = null;
  private originalMaterialCache: Map<string, THREE.Material | THREE.Material[]> = new Map();
  // Collision flash tracking
  // Delegated visual effects handler (optional). Allows extraction of collision flash logic.
  private visualEffectsDelegate?: {
    flashCollision(ids: string[]): void;
    update(): void;
  };
  // Track whether infrastructure has been ensured already to guarantee idempotency
  private infrastructureEnsured = false;

  // Phase 31.A: New API state tracking
  private lights: Map<string, THREE.Light> = new Map();
  private appearancePolicy: AppearancePolicy = "core-default";
  private infrastructureMode: InfrastructureMode = "studio-default";
  private meshObservers: MeshObserver[] = [];

  constructor(options: GraphicsManagerOptions = {}) {
    const { renderingContext } = options;
    this._renderingContext = renderingContext;

    // DUAL-MODE OPERATION (Phase 3.B.1):
    // If RenderingContext provided → use its scene/camera/renderer (modern mode)
    // If not provided → create our own (legacy mode for backward compatibility)
    if (renderingContext) {
      // Modern mode: Use RenderingContext infrastructure
      this.scene = renderingContext.scene;
      this.camera = renderingContext.camera;

      // RenderingContext might have NullRenderer (headless)
      // GraphicsManager requires WebGLRenderer for full functionality
      if (renderingContext.renderer instanceof NullRenderer) {
        throw new Error("GraphicsManager requires WebGLRenderer. RenderingContext has NullRenderer (headless mode not supported).");
      }
      this.renderer = renderingContext.renderer as THREE.WebGLRenderer;

      // Camera controls: CameraControlsService manages OrbitControls
      // For now, create controls manually (future: delegate to service)
      this.setupCameraControls();

      // Service mode regression fix (Phase 4 dual-mode migration): ensure loading screen cleared & renderer mounted.
      // Legacy path cleared the #app innerHTML before appending domElement. Service path skipped this causing
      // the "Loading Physics Simulation Studio..." message to persist. We replicate minimal legacy behavior here.
      try {
        const appContainer = typeof document !== "undefined" ? document.getElementById("app") : null;
        if (appContainer && !renderingContext.isMounted) {
          // Clear loading content but preserve any non-loading controls (e.g., start button) by selective removal.
          // Remove .loading element only to avoid deleting other interactive elements inadvertently.
          const loadingEl = appContainer.querySelector(".loading");
          if (loadingEl) {
            loadingEl.remove();
          }
          // Mount renderer canvas
          renderingContext.mount(appContainer);
        } else if (appContainer) {
          // Mounted already (e.g., custom canvas provided) -> still clear loading element to guarantee determinism.
          const loadingEl = appContainer.querySelector(".loading");
          if (loadingEl) {
            loadingEl.remove();
          }
        }
      } catch {
        /* ignore DOM mount errors in headless/test environments */
      }
    } else {
      // Legacy mode: Create our own scene/camera/renderer
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
      this.renderer = new THREE.WebGLRenderer({ antialias: true });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.setClearColor(0x202020);

      // Find the app container and append renderer
      const appContainer = document.getElementById("app");
      if (appContainer) {
        // Clear loading message
        appContainer.innerHTML = "";
        appContainer.appendChild(this.renderer.domElement);
      } else {
        document.body.appendChild(this.renderer.domElement);
      }

      // Set up camera controls
      this.setupCameraControls();
    }

    // Set up camera controls
    this.setupCameraControls();

    // Phase 31.C: Infrastructure setup now deferred to respect infrastructure mode
    // Call ensureInfrastructure() after construction or mode changes to set up appropriate infrastructure

    // Position camera for better view
    this.camera.position.set(5, 5, 5);
    this.camera.lookAt(0, 0, 0);

    // Legacy static test objects removed (Phase 9): rendering now starts with empty scene for physics-driven objects
  }

  private setupCameraControls(): void {
    // Phase 3.B.4: Use CameraControlsService when RenderingContext provided
    if (this._renderingContext) {
      // Service mode - get controls from CameraControlsService
      // The service was already mounted during RenderingContext construction
      const controls = this._renderingContext.controls.getControls();
      if (controls) {
        this.cameraControls = controls;
      }
      return;
    }

    // Legacy mode - create OrbitControls directly
    this.cameraControls = new OrbitControls(this.camera, this.renderer.domElement);
    this.cameraControls.enableDamping = true;
    this.cameraControls.dampingFactor = 0.05;
    this.cameraControls.enableZoom = true;
    this.cameraControls.enableRotate = true;
    this.cameraControls.enablePan = true;
  }

  private setupLighting(): void {
    // Renderer core tweaks (guard in test env where renderer might be mocked)
    try {
      this.renderer.shadowMap.enabled = true;
      const threeDyn = THREE as unknown as {
        PCFSoftShadowMap?: unknown;
        SRGBColorSpace?: unknown;
        sRGBEncoding?: unknown;
        ACESFilmicToneMapping?: unknown;
      };
      const soft = threeDyn.PCFSoftShadowMap;
      if (soft !== undefined && (this.renderer.shadowMap as unknown)) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (this.renderer.shadowMap as unknown as { type?: unknown }).type = soft;
      }
      const srgb = threeDyn.SRGBColorSpace || threeDyn.sRGBEncoding;
      const rendererExt = this.renderer as unknown as RendererExt;
      if ("outputColorSpace" in rendererExt && srgb) {
        (rendererExt as unknown as Record<string, unknown>).outputColorSpace = srgb as unknown;
      }
      const aces = threeDyn.ACESFilmicToneMapping;
      if ("toneMapping" in rendererExt && aces !== undefined) {
        (rendererExt as unknown as Record<string, unknown>).toneMapping = aces as unknown;
        (rendererExt as unknown as Record<string, unknown>).toneMappingExposure = 1.0;
      }
    } catch {
      /* ignore in headless/mocked environments */
    }

    // Create lights using helper methods
    this.createAmbientLight();
    this.createHemisphereLight();
    this.createDirectionalLight();
  }

  private setupGridHelper(): void {
    // Add grid helper for spatial reference
    const gridHelper = new THREE.GridHelper(20, 20, 0x444444, 0x444444);
    this.scene.add(gridHelper);
  }

  private createAmbientLight(): THREE.AmbientLight {
    // Ambient light: gentle base illumination (reduced intensity to avoid washing out directional/hemisphere)
    const ambient = new THREE.AmbientLight(0xffffff, 0.25);
    this.scene.add(ambient);
    return ambient;
  }

  private createHemisphereLight(): THREE.HemisphereLight {
    // Hemisphere light: sky vs ground subtle color contrast for better shape readability
    const hemi = new THREE.HemisphereLight(0xddeeff, 0x202020, 0.55);
    hemi.position.set(0, 50, 0);
    this.scene.add(hemi);
    return hemi;
  }

  private createDirectionalLight(): THREE.DirectionalLight {
    // Directional light: primary shadow casting light
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(15, 25, 10);
    dir.castShadow = true;
    // Configure shadow quality (guarded)
    try {
      dir.shadow.mapSize.width = 1024;
      dir.shadow.mapSize.height = 1024;
      dir.shadow.camera.near = 0.5;
      dir.shadow.camera.far = 150;
      // Slightly larger shadow camera frustum for towers / stacks
      const cam = dir.shadow.camera as unknown as ShadowCameraExt;
      cam.left = -40;
      cam.right = 40;
      cam.top = 40;
      cam.bottom = -40;
    } catch {
      /* ignore if shadow camera not available (mock) */
    }
    this.scene.add(dir);
    return dir;
  }

  public getScene(): THREE.Scene {
    return this.scene;
  }

  public getCamera(): THREE.Camera {
    return this.camera;
  }

  public getRenderer(): THREE.WebGLRenderer {
    return this.renderer;
  }

  public getCameraControls(): OrbitControls {
    return this.cameraControls;
  }

  /**
   * Get the RenderingContext (Phase 4.2)
   * @returns RenderingContext if in service mode, undefined in legacy mode
   * @since Phase 4.2
   */
  public getRenderingContext(): RenderingContext | undefined {
    return this._renderingContext;
  }

  private animationFrameId: number | null = null;
  private renderCallbacks: ((deltaTime: number) => void)[] = [];

  public start(): void {
    if (this.animationFrameId !== null) {
      return; // Already running
    }

    const animate = () => {
      this.animationFrameId = requestAnimationFrame(animate);

      // Update camera controls (if available)
      this.cameraControls?.update();

      // Calculate deltaTime (if needed, for now just pass a dummy value)
      const deltaTime = 1 / 60; // Assuming 60 FPS for now

      this.renderCallbacks.forEach((callback) => callback(deltaTime));

      this.renderer.render(this.scene, this.camera);
    };

    animate();
  }

  public stop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.cameraControls?.dispose();
  }

  public addRenderCallback(callback: (deltaTime: number) => void): void {
    this.renderCallbacks.push(callback);
  }

  public removeRenderCallback(callback: (deltaTime: number) => void): void {
    this.renderCallbacks = this.renderCallbacks.filter((cb) => cb !== callback);
  }

  /**
   * Add a mesh to the scene.
   *
   * @deprecated This method is deprecated as of Phase 4.6. Use RenderingContext with ObjectRegistry instead:
   *
   * **Migration Path:**
   * ```typescript
   * // OLD (deprecated):
   * graphicsManager.addMesh(id, position, rotation, geometryType);
   *
   * // NEW (recommended):
   * const { registry, geometry } = renderingContext;
   * const geom = geometry.acquire(geometryType === "cube" ? "box" : "sphere", {});
   * const mesh = new Mesh(geom);
   * mesh.position.set(position.x, position.y, position.z);
   * mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
   * const handle = registry.create({ id, object: mesh });
   * scene.add(mesh);
   * ```
   *
   * **Why Migrate:**
   * - Better lifecycle management via RegistryHandle
   * - Geometry pooling for performance
   * - Material policy management
   * - O(1) object lookup
   * - Cleaner separation of concerns
   *
   * See examples in:
   * - `src/plugins/rigid-body/RigidBodyRenderer.ts` (_updateServiceMode)
   * - `src/plugins/solar-system/SolarSystemRenderer.ts` (_updateServiceMode)
   *
   * @param id - Unique identifier for the mesh
   * @param position - World position {x, y, z}
   * @param rotation - Quaternion rotation {x, y, z, w}
   * @param geometryType - "cube" or "sphere"
   */
  public addMesh(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }, geometryType: "cube" | "sphere"): void {
    // Phase 3.B.2: Dual-mode geometry creation
    let geometry: THREE.BufferGeometry;
    if (this._renderingContext) {
      // Modern mode: Use GeometryPoolManager
      const geometryType_normalized = geometryType === "cube" ? "box" : "sphere";
      geometry = this._renderingContext.geometry.acquire(geometryType_normalized, {});
    } else {
      // Legacy mode: Create geometry directly
      if (geometryType === "cube") {
        geometry = new THREE.BoxGeometry();
      } else {
        geometry = new THREE.SphereGeometry();
      }
    }

    // Phase 3.B.2: Dual-mode material creation
    let material: THREE.MeshLambertMaterial;
    let assignedColor: number;

    if (this._renderingContext) {
      // Modern mode: Use MaterialPolicyManager
      const policy = this.appearancePolicy === "neutral" ? "neutral" : "default";
      const createdMaterial = this._renderingContext.materials.create({ kind: "lambert" }, { entityId: id, policyName: policy });
      material = createdMaterial as THREE.MeshLambertMaterial;

      // Extract color from material
      if (material.color) {
        assignedColor = material.color.getHex();
      } else {
        assignedColor = 0x808080; // Fallback
      }
    } else {
      // Legacy mode: Create material directly based on appearance policy
      if (this.appearancePolicy === "neutral") {
        // Neutral appearance: Use neutral gray for all meshes
        assignedColor = 0x808080; // Neutral gray
        material = new THREE.MeshLambertMaterial({ color: assignedColor });
      } else {
        // Core-default appearance: Use deterministic palette colors
        // Visual Correctness (Task 22): Align fallback renderer path visuals with physics object creation quality.
        // Use Lambert material for lighting interaction, varied pleasant colors, and enable shadows.
        // Deterministic palette cycling for test determinism (avoid all cubes sharing same random color in small sample)
        const palette = [
          0xff6b6b, // Red
          0x4ecdc4, // Teal
          0x45b7d1, // Blue
          0x96ceb4, // Green
          0xffeaa7, // Yellow
          0xdda0dd, // Plum
          0xf39c12, // Orange
          0xe74c3c, // Dark Red
        ];
        // Deterministic color from id hash to avoid randomness & guarantee variation across multiple entities.
        let hash = 0;
        for (let i = 0; i < id.length; i++) {
          hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
        }
        // Deterministic color purely from id hash to ensure stability across creation orders
        const baseIndex = hash % palette.length;
        assignedColor = palette[baseIndex];
        material = new THREE.MeshLambertMaterial({ color: assignedColor });
      }

      // Explicit flag for tests in environments where Three's prototype flag may differ
      (material as unknown as { isMeshLambertMaterial?: boolean }).isMeshLambertMaterial = true;
    }

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position.x, position.y, position.z);
    mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    // Phase 31.B: Add userData markers for tracking core vs plugin materials
    (mesh.userData ||= {}).__assignedColor = assignedColor;
    if (this.appearancePolicy === "neutral") {
      mesh.userData.__coreNeutral = true;
      mesh.userData.__appearancePolicy = "neutral";
    }
    this.scene.add(mesh);
    this.meshes.set(id, mesh);

    // Phase 31.A: Notify mesh observers
    this.notifyMeshObservers("added", id, mesh);
  }

  /**
   * Remove a mesh from the scene.
   *
   * @deprecated This method is deprecated as of Phase 4.6. Use RenderingContext with ObjectRegistry instead:
   *
   * **Migration Path:**
   * ```typescript
   * // OLD (deprecated):
   * graphicsManager.removeMesh(id);
   *
   * // NEW (recommended):
   * const handle = this.handles.get(id);
   * if (handle) {
   *   handle.dispose(); // Removes from registry AND scene
   *   this.handles.delete(id);
   * }
   * ```
   *
   * **Why Migrate:**
   * - Automatic scene removal via RegistryHandle.dispose()
   * - Proper cleanup of all resources
   * - No manual scene manipulation needed
   * - Prevents memory leaks
   *
   * See examples in:
   * - `src/plugins/rigid-body/RigidBodyRenderer.ts` (clear method)
   * - `src/plugins/solar-system/SolarSystemRenderer.ts` (clear method)
   *
   * @param id - Unique identifier for the mesh to remove
   */
  public removeMesh(id: string): void {
    this.removeMeshInternal(id);
  }

  /**
   * Update mesh position and rotation.
   *
   * @deprecated This method is deprecated as of Phase 4.6. Use RenderingContext with ObjectRegistry instead:
   *
   * **Migration Path:**
   * ```typescript
   * // OLD (deprecated):
   * graphicsManager.updateMesh(id, position, rotation);
   *
   * // NEW (recommended):
   * const obj = registry.get(id);
   * if (obj && "position" in obj) {
   *   (obj as Mesh).position.set(position.x, position.y, position.z);
   *   (obj as Mesh).quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
   * }
   * ```
   *
   * **Why Migrate:**
   * - Direct object manipulation (no indirection)
   * - O(1) lookup via ObjectRegistry
   * - Type-safe operations
   * - More flexible (update any property)
   *
   * See examples in:
   * - `src/plugins/rigid-body/RigidBodyRenderer.ts` (_updateServiceMode)
   * - `src/plugins/velocity-vector/VelocityVectorRenderer.ts` (_updateServiceMode)
   *
   * @param id - Unique identifier for the mesh
   * @param position - New world position {x, y, z}
   * @param rotation - New quaternion rotation {x, y, z, w}
   */
  public updateMesh(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }): void {
    this.setTransform(id, position, rotation);
  }

  // New physics object management methods
  public removeTestObjects(): void {
    // Remove the static test objects
    const testCube = this.meshes.get("test-cube");
    const testSphere = this.meshes.get("test-sphere");

    if (testCube) {
      this.scene.remove(testCube);
      this.meshes.delete("test-cube");
    }

    if (testSphere) {
      this.scene.remove(testSphere);
      this.meshes.delete("test-sphere");
    }
  }

  public createPhysicsObject(id: string, type: "cube" | "sphere" | "cylinder", position: { x: number; y: number; z: number }, size: any): THREE.Mesh {
    let geometry: THREE.BufferGeometry;

    switch (type) {
      case "cube":
        geometry = new THREE.BoxGeometry(size.width || 1, size.height || 1, size.depth || 1);
        break;
      case "sphere":
        geometry = new THREE.SphereGeometry(size.radius || 0.5, 32, 32);
        break;
      case "cylinder":
        geometry = new THREE.CylinderGeometry(size.radius || 0.5, size.radius || 0.5, size.height || 1, 32);
        break;
      default:
        throw new Error(`Unsupported physics object type: ${type}`);
    }

    // Phase 31.B: Create material based on appearance policy (same logic as addMesh)
    let material: THREE.MeshLambertMaterial;
    let assignedColor: number;

    if (this.appearancePolicy === "neutral") {
      // Neutral appearance: Use neutral gray for all meshes
      assignedColor = 0x808080; // Neutral gray
      material = new THREE.MeshLambertMaterial({
        color: assignedColor,
        transparent: false,
      });
    } else {
      // Core-default appearance: Use deterministic palette colors
      const palette = [
        0xff6b6b, // Red
        0x4ecdc4, // Teal
        0x45b7d1, // Blue
        0x96ceb4, // Green
        0xffeaa7, // Yellow
        0xdda0dd, // Plum
        0xf39c12, // Orange
        0xe74c3c, // Dark Red
      ];
      // Deterministic color from id hash to avoid randomness & guarantee variation across multiple entities.
      let hash = 0;
      for (let i = 0; i < id.length; i++) {
        hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
      }
      const baseIndex = hash % palette.length;
      assignedColor = palette[baseIndex];
      material = new THREE.MeshLambertMaterial({
        color: assignedColor,
        transparent: false,
      });
    }

    (material as unknown as { isMeshLambertMaterial?: boolean }).isMeshLambertMaterial = true;

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position.x, position.y, position.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    // Phase 31.B: Add userData markers for tracking core vs plugin materials
    (mesh.userData ||= {}).__assignedColor = assignedColor;
    if (this.appearancePolicy === "neutral") {
      mesh.userData.__coreNeutral = true;
      mesh.userData.__appearancePolicy = "neutral";
    }

    this.scene.add(mesh);
    this.meshes.set(id, mesh);

    // Phase 31.A: Notify mesh observers
    this.notifyMeshObservers("added", id, mesh);

    return mesh;
  }

  /** Public API: physics object removal delegates to shared mesh removal helper. */
  public removePhysicsObject(id: string): void {
    this.removeMeshInternal(id);
  }
  /** Public API: update object transform delegates to shared transform helper. */
  public updateObjectTransform(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }): void {
    this.setTransform(id, position, rotation);
  }

  public getMesh(id: string): THREE.Mesh | undefined {
    return this.meshes.get(id);
  }

  public highlightSelection(id: string | null): void {
    // Phase 3.B.4: Delegate to SelectionService when using RenderingContext
    if (this._renderingContext) {
      // Service mode - delegate to SelectionService
      if (id === null) {
        this._renderingContext.selection.deselect();
      } else {
        this._renderingContext.selection.select(id);
      }
      return;
    }

    // Legacy mode - use internal implementation
    // Always clear any existing highlight first to ensure deterministic state
    if (this.highlightedId) {
      const prevId = this.highlightedId;
      const prevMesh = this.meshes.get(prevId);
      const original = this.originalMaterialCache.get(prevId);

      if (prevMesh && original) {
        // Phase 31.B: Handle neutral appearance policy on restore
        // Check if the cached material is the core neutral material or a plugin override
        const originalMaterial = original as THREE.MeshLambertMaterial;
        const isOriginalNeutral = prevMesh.userData.__coreNeutral && this.appearancePolicy === "neutral" && originalMaterial.color.getHex() === 0x808080;

        if (isOriginalNeutral) {
          // For core-applied neutral materials, restore to fresh neutral gray material
          const neutralMaterial = new THREE.MeshLambertMaterial({ color: 0x808080 });
          (neutralMaterial as unknown as { isMeshLambertMaterial?: boolean }).isMeshLambertMaterial = true;
          prevMesh.material = neutralMaterial;
        } else {
          // For plugin-applied materials or non-neutral materials, use the cached original
          prevMesh.material = original;
        }
        (prevMesh.userData ||= {}).__highlighted = false;
      } else if (prevMesh) {
        // Fallback: even if original material missing, ensure flag cleared
        (prevMesh.userData ||= {}).__highlighted = false;
      }
      this.originalMaterialCache.delete(prevId);
      this.highlightedId = null;
    }

    if (!id) return; // nothing new to highlight
    const mesh = this.meshes.get(id);
    if (!mesh) return; // entity has no mesh yet

    // Cache original material (only if not already cached to avoid overwriting on re-select)
    if (!this.originalMaterialCache.has(id)) {
      this.originalMaterialCache.set(id, mesh.material);
    }
    const highlightMat = new THREE.MeshLambertMaterial({
      color: 0xffff00,
      emissive: 0x333300,
    });
    mesh.material = highlightMat;
    (mesh.userData ||= {}).__highlighted = true;
    this.highlightedId = id;
  }

  /**
   * Trigger a temporary collision flash on the provided entity ids.
   * Each call resets the flash duration (1 frame) so consecutive events persist until a quiet frame.
   */
  public flashCollision(ids: string[]): void {
    // Phase 3.B.4: Delegate to VisualEffectsBus when using RenderingContext
    if (this._renderingContext) {
      // Service mode - delegate to VisualEffectsBus
      this._renderingContext.effects.flashCollision(ids);
      return;
    }

    // Legacy mode - delegate to visualEffectsDelegate if available
    // Backwards-compatible delegating method (kept to satisfy existing interface & tests).
    this.visualEffectsDelegate?.flashCollision(ids);
  }

  /**
   * Called once per render update to decay collision flash flags.
   */
  public updateCollisionFlashes(): void {
    this.visualEffectsDelegate?.update();
  }

  /** Attach a visual effects delegate (one-time). */
  public attachVisualEffects(delegate: { flashCollision(ids: string[]): void; update(): void }): void {
    this.visualEffectsDelegate = delegate;
  }

  private getRandomColor(): number {
    // Generate pleasant colors for physics objects
    const colors = [
      0xff6b6b, // Red
      0x4ecdc4, // Teal
      0x45b7d1, // Blue
      0x96ceb4, // Green
      0xffeaa7, // Yellow
      0xdda0dd, // Plum
      0xf39c12, // Orange
      0xe74c3c, // Dark red
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  // Shared helpers to avoid duplicated implementations (sonarjs/no-identical-functions)
  private removeMeshInternal(id: string): void {
    const mesh = this.meshes.get(id);
    if (!mesh) return;
    this.scene.remove(mesh);
    this.meshes.delete(id);

    // Phase 31.A: Notify mesh observers
    this.notifyMeshObservers("removed", id);
  }

  private setTransform(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }): void {
    const mesh = this.meshes.get(id);
    if (!mesh) return;
    mesh.position.set(position.x, position.y, position.z);
    mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
  }

  public setBackgroundColor(hex: string): void {
    try {
      this.scene.background = new THREE.Color(hex);
    } catch {
      /* ignore in non-Three test env */
    }
  }

  public ensureInfrastructure(): { added: number; total: number } {
    // Phase 3.B.4: Delegate to InfrastructureService when using RenderingContext
    if (this._renderingContext) {
      // Service mode - delegate to InfrastructureService
      // Note: InfrastructureService manages its own state internally
      // For now, ensure basic lighting is added
      if (!this.infrastructureEnsured) {
        // Add default infrastructure based on current mode
        const mode = this.infrastructureMode;
        this._renderingContext.infrastructure.setMode(mode);

        // Count what was added by checking scene before/after
        const beforeCount = this.scene.children.filter((c) => ["AmbientLight", "HemisphereLight", "DirectionalLight", "GridHelper"].includes(c.type)).length;

        // Service will add lights based on mode
        // (Implementation will be enhanced in future phases)

        const afterCount = this.scene.children.filter((c) => ["AmbientLight", "HemisphereLight", "DirectionalLight", "GridHelper"].includes(c.type)).length;

        this.infrastructureEnsured = true;
        return { added: afterCount - beforeCount, total: afterCount };
      }

      const totalExisting = this.scene.children.filter((c) => ["AmbientLight", "HemisphereLight", "DirectionalLight", "GridHelper"].includes(c.type)).length;
      return { added: 0, total: totalExisting };
    }

    // Legacy mode - use internal implementation
    if (this.infrastructureEnsured) {
      const totalExisting = this.scene.children.filter((c) => ["AmbientLight", "HemisphereLight", "DirectionalLight", "GridHelper"].includes(c.type)).length;
      return { added: 0, total: totalExisting };
    }
    let added = 0;
    try {
      const typesPresent = new Set(this.scene.children.map((c) => c.type));

      // Phase 31.C: Respect infrastructure mode when adding infrastructure
      switch (this.infrastructureMode) {
        case "studio-default":
          // Add all lights and grid (original behavior)
          if (!typesPresent.has("AmbientLight")) {
            this.createAmbientLight();
            added++;
          }
          if (!typesPresent.has("HemisphereLight")) {
            this.createHemisphereLight();
            added++;
          }
          if (!typesPresent.has("DirectionalLight")) {
            this.createDirectionalLight();
            added++;
          }
          if (!typesPresent.has("GridHelper")) {
            const grid = new THREE.GridHelper(20, 20, 0x444444, 0x444444);
            this.scene.add(grid);
            added++;
          }
          break;

        case "minimal":
          // Add only grid helper
          if (!typesPresent.has("GridHelper")) {
            const grid = new THREE.GridHelper(20, 20, 0x444444, 0x444444);
            this.scene.add(grid);
            added++;
          }
          break;

        case "none":
          // Add no infrastructure - plugins must add what they need
          break;

        default:
          // Fallback to studio-default for unknown modes
          if (!typesPresent.has("AmbientLight")) {
            this.createAmbientLight();
            added++;
          }
          if (!typesPresent.has("HemisphereLight")) {
            this.createHemisphereLight();
            added++;
          }
          if (!typesPresent.has("DirectionalLight")) {
            this.createDirectionalLight();
            added++;
          }
          if (!typesPresent.has("GridHelper")) {
            const grid = new THREE.GridHelper(20, 20, 0x444444, 0x444444);
            this.scene.add(grid);
            added++;
          }
          break;
      }
    } catch {
      /* ignore if three unavailable */
    }
    this.infrastructureEnsured = true; // mark as ensured regardless of partial adds
    const total = this.scene.children.filter((c) => ["AmbientLight", "HemisphereLight", "DirectionalLight", "GridHelper"].includes(c.type)).length;
    return { added, total };
  }

  // Phase 31.A: Light management API implementations
  public addLight(id: string, config: LightConfig): void {
    try {
      // Remove existing light with same id if it exists
      this.removeLight(id);

      let light: THREE.Light;

      switch (config.type) {
        case "directional": {
          const dirLight = new THREE.DirectionalLight(config.color, config.intensity);
          dirLight.position.set(config.position.x, config.position.y, config.position.z);
          dirLight.target.position.set(config.target.x, config.target.y, config.target.z);

          if (config.castShadow) {
            dirLight.castShadow = true;
            if (config.shadow && dirLight.shadow) {
              dirLight.shadow.mapSize.width = config.shadow.mapSize.width;
              dirLight.shadow.mapSize.height = config.shadow.mapSize.height;
              const camera = dirLight.shadow.camera as THREE.OrthographicCamera;
              camera.left = config.shadow.camera.left;
              camera.right = config.shadow.camera.right;
              camera.top = config.shadow.camera.top;
              camera.bottom = config.shadow.camera.bottom;
              camera.near = config.shadow.camera.near;
              camera.far = config.shadow.camera.far;
            }
          }
          this.scene.add(dirLight.target); // DirectionalLight needs its target in scene
          light = dirLight;
          break;
        }

        case "ambient": {
          light = new THREE.AmbientLight(config.color, config.intensity);
          break;
        }

        case "point": {
          const pointLight = new THREE.PointLight(config.color, config.intensity, config.distance, config.decay);
          pointLight.position.set(config.position.x, config.position.y, config.position.z);

          if (config.castShadow) {
            pointLight.castShadow = true;
            if (config.shadow && pointLight.shadow) {
              pointLight.shadow.mapSize.width = config.shadow.mapSize.width;
              pointLight.shadow.mapSize.height = config.shadow.mapSize.height;
              const camera = pointLight.shadow.camera as THREE.PerspectiveCamera;
              camera.near = config.shadow.camera.near;
              camera.far = config.shadow.camera.far;
            }
          }
          light = pointLight;
          break;
        }

        default:
          // TypeScript exhaustiveness check
          const _exhaustive: never = config;
          throw new Error(`Unknown light type: ${String((_exhaustive as { type: string }).type)}`);
      }

      light.userData = { ...light.userData, managedLightId: id, managedLightConfig: config };
      this.lights.set(id, light);
      this.scene.add(light);
    } catch (error) {
      // Headless safety: don't throw if THREE objects can't be created
      getLogger().warn?.(`Failed to add light ${id}`, { error });
    }
  }

  public updateLight(id: string, config: LightConfig): void {
    // For now, implement as remove + add for simplicity
    // In the future, we could optimize by updating existing lights in place
    if (this.lights.has(id)) {
      this.removeLight(id);
      this.addLight(id, config);
    }
  }

  public removeLight(id: string): void {
    try {
      const light = this.lights.get(id);
      if (light) {
        // Remove target for directional lights
        if (light instanceof THREE.DirectionalLight && light.target) {
          this.scene.remove(light.target);
        }
        this.scene.remove(light);
        this.lights.delete(id);
      }
    } catch (error) {
      // Headless safety
      getLogger().warn?.(`Failed to remove light ${id}`, { error });
    }
  }

  // Phase 31.A: Appearance policy API implementations
  public setAppearancePolicy(policy: AppearancePolicy): void {
    const oldPolicy = this.appearancePolicy;
    this.appearancePolicy = policy;

    // Phase 31.B: Update existing meshes when policy changes
    if (oldPolicy !== policy) {
      this.updateExistingMeshesForPolicy(policy);
    }
  }

  public getAppearancePolicy(): AppearancePolicy {
    return this.appearancePolicy;
  }

  // Phase 31.B: Helper method to update existing meshes when appearance policy changes
  private updateExistingMeshesForPolicy(policy: AppearancePolicy): void {
    try {
      for (const [id, mesh] of this.meshes) {
        if (policy === "neutral") {
          // Switch to neutral gray
          const material = mesh.material as THREE.MeshLambertMaterial;
          material.color.setHex(0x808080);
          mesh.userData.__coreNeutral = true;
          mesh.userData.__appearancePolicy = "neutral";
          mesh.userData.__assignedColor = 0x808080;
        } else if (policy === "core-default") {
          // Switch to palette color
          // Generate the same deterministic color as addMesh would
          let hash = 0;
          for (let i = 0; i < id.length; i++) {
            hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
          }
          const palette = [
            0xff6b6b, // Red
            0x4ecdc4, // Teal
            0x45b7d1, // Blue
            0x96ceb4, // Green
            0xffeaa7, // Yellow
            0xdda0dd, // Plum
            0xf39c12, // Orange
            0xe74c3c, // Dark Red
          ];
          const baseIndex = hash % palette.length;
          const paletteColor = palette[baseIndex];

          const material = mesh.material as THREE.MeshLambertMaterial;
          material.color.setHex(paletteColor);
          mesh.userData.__assignedColor = paletteColor;
          delete mesh.userData.__coreNeutral;
          delete mesh.userData.__appearancePolicy;
        }
      }
    } catch (error) {
      getLogger().warn?.("Error updating meshes for appearance policy change", { error });
    }
  }

  // Phase 31.A: Infrastructure mode API implementations
  public setInfrastructureMode(mode: InfrastructureMode): void {
    const oldMode = this.infrastructureMode;
    this.infrastructureMode = mode;

    // Phase 31.C: Reset infrastructure flag if mode changes to allow re-evaluation
    if (oldMode !== mode) {
      this.infrastructureEnsured = false;
    }
    // Note: This doesn't retroactively remove existing infrastructure
    // The mode will be respected on next ensureInfrastructure() call
  }

  public getInfrastructureMode(): InfrastructureMode {
    return this.infrastructureMode;
  }

  // Phase 31.A: Mesh observer API implementation
  public registerMeshObserver(observer: MeshObserver): () => void {
    this.meshObservers.push(observer);

    // Return unregister function
    return () => {
      const index = this.meshObservers.indexOf(observer);
      if (index >= 0) {
        this.meshObservers.splice(index, 1);
      }
    };
  }

  // Helper method to notify observers when meshes are added
  private notifyMeshObservers(event: "added" | "removed", id: string, mesh?: THREE.Mesh): void {
    try {
      for (const observer of this.meshObservers) {
        if (event === "added" && observer.onAdded && mesh) {
          observer.onAdded(id, mesh);
        } else if (event === "removed" && observer.onRemoved) {
          observer.onRemoved(id);
        }
      }
    } catch (error) {
      getLogger().warn?.(`Error notifying mesh observers for ${event} event on ${id}`, { error });
    }
  }
}
