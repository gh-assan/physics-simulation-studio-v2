import * as THREE from "three";
import type { AxesConfig, FogConfig, GridConfig, IInfrastructureService, InfrastructureConfig, InfrastructureMode, LightConfig, Vector3 } from "./InfrastructureServiceTypes";

/**
 * Service for managing scene infrastructure (lights, grid, fog, axes)
 *
 * Provides preset modes and custom configuration for scene setup.
 * Headless-safe (no DOM dependencies).
 */
export class InfrastructureService implements IInfrastructureService {
  private _scene: THREE.Scene;
  private _currentMode: InfrastructureMode = "none";
  private _lights = new Map<string, THREE.Light>();
  private _grid: THREE.GridHelper | null = null;
  private _axes: THREE.AxesHelper | null = null;
  private _disposed = false;

  constructor(scene: THREE.Scene, initialMode: InfrastructureMode = "none") {
    this._scene = scene;
    if (initialMode !== "none") {
      this.setMode(initialMode);
    }
  }

  setMode(mode: InfrastructureMode): void {
    this._checkDisposed();

    const validModes: InfrastructureMode[] = ["studio-default", "minimal", "dark", "outdoor", "none"];
    if (!validModes.includes(mode)) {
      throw new Error(`Invalid mode: ${mode}`);
    }

    // Clean up current infrastructure
    this._clearInfrastructure();

    this._currentMode = mode;

    // Apply mode preset
    switch (mode) {
      case "studio-default":
        this._applyStudioDefault();
        break;
      case "minimal":
        this._applyMinimal();
        break;
      case "dark":
        this._applyDark();
        break;
      case "outdoor":
        this._applyOutdoor();
        break;
      case "none":
        // Already cleared
        break;
    }
  }

  getCurrentMode(): InfrastructureMode {
    return this._currentMode;
  }

  applyConfig(config: InfrastructureConfig): void {
    this._checkDisposed();

    // Apply lights
    if (config.lights) {
      for (const lightConfig of config.lights) {
        this.addLight(lightConfig);
      }
    }

    // Apply grid
    if (config.grid !== undefined) {
      this.setGrid(config.grid);
    }

    // Apply axes
    if (config.axes !== undefined) {
      this.setAxes(config.axes);
    }

    // Apply fog
    if (config.fog !== undefined) {
      this.setFog(config.fog);
    }
  }

  addLight(config: LightConfig): void {
    this._checkDisposed();

    if (this._lights.has(config.id)) {
      throw new Error(`Light with ID "${config.id}" already exists`);
    }

    const light = this._createLight(config);
    light.userData.managedLightId = config.id;

    this._lights.set(config.id, light);
    this._scene.add(light);
  }

  removeLight(id: string): void {
    this._checkDisposed();

    const light = this._lights.get(id);
    if (!light) {
      return; // Silently ignore non-existent lights
    }

    this._scene.remove(light);
    light.dispose?.();
    this._lights.delete(id);
  }

  updateLight(config: LightConfig): void {
    this._checkDisposed();

    if (!this._lights.has(config.id)) {
      throw new Error(`Light with ID "${config.id}" not found`);
    }

    // Remove old light
    this.removeLight(config.id);

    // Add updated light
    this.addLight(config);
  }

  getLight(id: string): THREE.Light | undefined {
    return this._lights.get(id);
  }

  getLightIds(): string[] {
    return Array.from(this._lights.keys());
  }

  setGrid(config: GridConfig | false): void {
    this._checkDisposed();

    // Remove existing grid
    if (this._grid) {
      this._scene.remove(this._grid);
      this._grid.dispose();
      this._grid = null;
    }

    // Add new grid if requested
    if (config !== false) {
      const colorCenterLine = config.colorCenterLine ?? 0x444444;
      const colorGrid = config.colorGrid ?? 0x888888;
      this._grid = new THREE.GridHelper(config.size, config.divisions, colorCenterLine, colorGrid);
      this._scene.add(this._grid);
    }
  }

  setAxes(config: AxesConfig | false): void {
    this._checkDisposed();

    // Remove existing axes
    if (this._axes) {
      this._scene.remove(this._axes);
      this._axes.dispose();
      this._axes = null;
    }

    // Add new axes if requested
    if (config !== false) {
      this._axes = new THREE.AxesHelper(config.size);
      this._scene.add(this._axes);
    }
  }

  setFog(config: FogConfig | false): void {
    this._checkDisposed();

    if (config === false) {
      this._scene.fog = null;
    } else {
      this._scene.fog = new THREE.Fog(config.color, config.near, config.far);
    }
  }

  dispose(): void {
    if (this._disposed) {
      return;
    }

    this._clearInfrastructure();
    this._disposed = true;
  }

  // Private helper methods

  private _checkDisposed(): void {
    if (this._disposed) {
      throw new Error("InfrastructureService has been disposed");
    }
  }

  private _clearInfrastructure(): void {
    // Clear lights
    for (const id of Array.from(this._lights.keys())) {
      this.removeLight(id);
    }

    // Clear grid
    this.setGrid(false);

    // Clear axes
    this.setAxes(false);

    // Clear fog
    this.setFog(false);
  }

  private _createLight(config: LightConfig): THREE.Light {
    let light: THREE.Light;

    switch (config.type) {
      case "directional": {
        const dirLight = new THREE.DirectionalLight(config.color, config.intensity);
        if (config.position) {
          dirLight.position.set(config.position.x, config.position.y, config.position.z);
        }
        if (config.target) {
          dirLight.target.position.set(config.target.x, config.target.y, config.target.z);
          this._scene.add(dirLight.target);
        }
        if (config.castShadow) {
          dirLight.castShadow = true;
          if (config.shadow) {
            this._configureShadow(dirLight, config.shadow);
          }
        }
        light = dirLight;
        break;
      }

      case "ambient": {
        light = new THREE.AmbientLight(config.color, config.intensity);
        break;
      }

      case "point": {
        const pointLight = new THREE.PointLight(config.color, config.intensity);
        if (config.position) {
          pointLight.position.set(config.position.x, config.position.y, config.position.z);
        }
        if (config.distance !== undefined) {
          pointLight.distance = config.distance;
        }
        if (config.decay !== undefined) {
          pointLight.decay = config.decay;
        }
        if (config.castShadow) {
          pointLight.castShadow = true;
          if (config.shadow) {
            this._configureShadow(pointLight, config.shadow);
          }
        }
        light = pointLight;
        break;
      }

      case "hemisphere": {
        const hemiLight = new THREE.HemisphereLight(config.color, config.groundColor ?? 0x444444, config.intensity);
        if (config.position) {
          hemiLight.position.set(config.position.x, config.position.y, config.position.z);
        }
        light = hemiLight;
        break;
      }

      case "spot": {
        const spotLight = new THREE.SpotLight(config.color, config.intensity);
        if (config.position) {
          spotLight.position.set(config.position.x, config.position.y, config.position.z);
        }
        if (config.target) {
          spotLight.target.position.set(config.target.x, config.target.y, config.target.z);
          this._scene.add(spotLight.target);
        }
        if (config.distance !== undefined) {
          spotLight.distance = config.distance;
        }
        if (config.decay !== undefined) {
          spotLight.decay = config.decay;
        }
        if (config.angle !== undefined) {
          spotLight.angle = config.angle;
        }
        if (config.penumbra !== undefined) {
          spotLight.penumbra = config.penumbra;
        }
        if (config.castShadow) {
          spotLight.castShadow = true;
          if (config.shadow) {
            this._configureShadow(spotLight, config.shadow);
          }
        }
        light = spotLight;
        break;
      }

      default:
        throw new Error(`Unsupported light type: ${config.type}`);
    }

    return light;
  }

  private _configureShadow(light: THREE.DirectionalLight | THREE.PointLight | THREE.SpotLight, shadowConfig: NonNullable<LightConfig["shadow"]>): void {
    if (shadowConfig.mapSize) {
      light.shadow.mapSize.width = shadowConfig.mapSize.width;
      light.shadow.mapSize.height = shadowConfig.mapSize.height;
    }

    if (shadowConfig.camera) {
      const cam = light.shadow.camera;
      if (shadowConfig.camera.near !== undefined) cam.near = shadowConfig.camera.near;
      if (shadowConfig.camera.far !== undefined) cam.far = shadowConfig.camera.far;

      // Only orthographic cameras have these properties (directional/spot)
      if ("left" in cam) {
        if (shadowConfig.camera.left !== undefined) cam.left = shadowConfig.camera.left;
        if (shadowConfig.camera.right !== undefined) cam.right = shadowConfig.camera.right;
        if (shadowConfig.camera.top !== undefined) cam.top = shadowConfig.camera.top;
        if (shadowConfig.camera.bottom !== undefined) cam.bottom = shadowConfig.camera.bottom;
      }
    }

    if (shadowConfig.bias !== undefined) {
      light.shadow.bias = shadowConfig.bias;
    }
    if (shadowConfig.normalBias !== undefined) {
      light.shadow.normalBias = shadowConfig.normalBias;
    }
  }

  // Mode presets

  private _applyStudioDefault(): void {
    // Main directional light with shadows
    this.addLight({
      type: "directional",
      id: "__studio_main",
      color: 0xffffff,
      intensity: 1.0,
      position: { x: 10, y: 20, z: 10 },
      castShadow: true,
      shadow: {
        mapSize: { width: 2048, height: 2048 },
        camera: {
          near: 0.5,
          far: 500,
          left: -50,
          right: 50,
          top: 50,
          bottom: -50,
        },
      },
    });

    // Fill ambient light
    this.addLight({
      type: "ambient",
      id: "__studio_ambient",
      color: 0x404040,
      intensity: 0.4,
    });

    // Grid
    this.setGrid({ size: 100, divisions: 100 });
  }

  private _applyMinimal(): void {
    // Grid only
    this.setGrid({ size: 50, divisions: 50 });
  }

  private _applyDark(): void {
    // Very low ambient light
    this.addLight({
      type: "ambient",
      id: "__dark_ambient",
      color: 0x202020,
      intensity: 0.1,
    });
  }

  private _applyOutdoor(): void {
    // Bright directional light (sun)
    this.addLight({
      type: "directional",
      id: "__outdoor_sun",
      color: 0xffffee,
      intensity: 1.5,
      position: { x: 50, y: 100, z: 50 },
      castShadow: true,
    });

    // Hemisphere light (sky)
    this.addLight({
      type: "hemisphere",
      id: "__outdoor_sky",
      color: 0x87ceeb,
      groundColor: 0x8b7355,
      intensity: 0.6,
    });
  }
}
