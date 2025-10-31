/**
 * @file CameraControlsService.ts
 * @description Camera controls management with OrbitControls wrapper
 */

import type { ILogger } from "@interfaces/ILogger";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { CameraControlsOptions, CameraPreset, ICameraControlsService } from "./CameraControlsServiceTypes";

/**
 * Camera controls service implementation
 * Wraps THREE.js OrbitControls with deferred DOM binding and preset management
 */
export class CameraControlsService implements ICameraControlsService {
  private _controls: OrbitControls | undefined = undefined;
  private _domElement: HTMLElement | undefined = undefined;
  private _disposed = false;

  constructor(
    private readonly _camera: THREE.Camera,
    private readonly _logger: ILogger
  ) {}

  mount(domElement: HTMLElement): void {
    this._checkDisposed();

    if (this._domElement) {
      throw new Error("Already mounted");
    }

    this._domElement = domElement;
    this._controls = new OrbitControls(this._camera, domElement);
    this._controls.enableDamping = true;
    this._controls.dampingFactor = 0.05;
    this._controls.enabled = true;
  }

  isMounted(): boolean {
    return this._domElement !== undefined;
  }

  getCamera(): THREE.Camera {
    return this._camera;
  }

  getControls(): OrbitControls | undefined {
    return this._controls;
  }

  enable(): void {
    this._checkDisposed();
    this._checkMounted();
    this._controls!.enabled = true;
  }

  disable(): void {
    this._checkDisposed();
    this._checkMounted();
    this._controls!.enabled = false;
  }

  isEnabled(): boolean {
    if (!this._controls) {
      return false;
    }
    return this._controls.enabled;
  }

  setTarget(x: number, y: number, z: number): void {
    this._checkDisposed();
    this._checkMounted();
    this._controls!.target.set(x, y, z);
  }

  getTarget(): THREE.Vector3 {
    if (!this._controls) {
      return new THREE.Vector3(0, 0, 0);
    }
    return this._controls.target.clone();
  }

  setPreset(preset: CameraPreset, distance = 20): void {
    this._checkDisposed();
    this._checkMounted();

    const target = this._controls!.target;

    switch (preset) {
      case "top":
        this._camera.position.set(target.x, target.y + distance, target.z);
        break;
      case "front":
        this._camera.position.set(target.x, target.y, target.z + distance);
        break;
      case "side":
        this._camera.position.set(target.x + distance, target.y, target.z);
        break;
      case "isometric": {
        const offset = distance / Math.sqrt(3);
        this._camera.position.set(target.x + offset, target.y + offset, target.z + offset);
        break;
      }
      default:
        throw new Error(`Unknown preset: ${preset}`);
    }

    this._camera.lookAt(target.x, target.y, target.z);
    this._controls!.update();
  }

  setOptions(options: CameraControlsOptions): void {
    this._checkDisposed();
    this._checkMounted();

    const controls = this._controls!;

    if (options.enableZoom !== undefined) {
      controls.enableZoom = options.enableZoom;
    }

    if (options.enableRotate !== undefined) {
      controls.enableRotate = options.enableRotate;
    }

    if (options.enablePan !== undefined) {
      controls.enablePan = options.enablePan;
    }

    if (options.minDistance !== undefined) {
      if (options.minDistance < 0) {
        throw new Error("minDistance must be >= 0");
      }
      controls.minDistance = options.minDistance;
    }

    if (options.maxDistance !== undefined) {
      if (options.maxDistance <= controls.minDistance) {
        throw new Error("maxDistance must be > minDistance");
      }
      controls.maxDistance = options.maxDistance;
    }
  }

  update(): void {
    if (this._disposed || !this._controls) {
      return;
    }
    this._controls.update();
  }

  dispose(): void {
    if (this._disposed) {
      return;
    }

    if (this._controls) {
      this._controls.dispose();
      this._controls = undefined;
    }

    this._domElement = undefined;
    this._disposed = true;
    this._logger.debug("CameraControlsService disposed");
  }

  private _checkDisposed(): void {
    if (this._disposed) {
      throw new Error("Service has been disposed");
    }
  }

  private _checkMounted(): void {
    if (!this._controls) {
      throw new Error("Controls not mounted");
    }
  }
}
