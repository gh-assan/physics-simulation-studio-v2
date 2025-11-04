/**
 * @file cameraControlsHelpers.ts
 * @description Test helpers for CameraControlsService tests
 */

import type { ICameraControlsService } from "@rendering/CameraControlsServiceTypes";
import * as THREE from "three";

// ================================
// Setup Helpers
// ================================

export function createTestCamera(position = { x: 10, y: 10, z: 10 }): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
  camera.position.set(position.x, position.y, position.z);
  return camera;
}

export function createMockDomElement(): HTMLElement {
  return document.createElement("div");
}

// ================================
// Camera Position Helpers
// ================================

export function getCameraPosition(camera: THREE.Camera): THREE.Vector3 {
  return camera.position;
}

export function getCameraDistance(camera: THREE.Camera): number {
  return camera.position.length();
}

// ================================
// Assertion Helpers
// ================================

export function expectMounted(service: ICameraControlsService) {
  expect(service.isMounted()).toBe(true);
}

export function expectNotMounted(service: ICameraControlsService) {
  expect(service.isMounted()).toBe(false);
}

export function expectEnabled(service: ICameraControlsService) {
  expect(service.isEnabled()).toBe(true);
}

export function expectDisabled(service: ICameraControlsService) {
  expect(service.isEnabled()).toBe(false);
}

export function expectTarget(service: ICameraControlsService, x: number, y: number, z: number) {
  const target = service.getTarget();
  expect(target.x).toBe(x);
  expect(target.y).toBe(y);
  expect(target.z).toBe(z);
}

export function expectPosition(camera: THREE.Camera, x: number, y: number, z: number) {
  const pos = camera.position;
  expect(pos.x).toBe(x);
  expect(pos.y).toBe(y);
  expect(pos.z).toBe(z);
}

export function expectDistanceCloseTo(camera: THREE.Camera, expectedDistance: number, precision = 1) {
  expect(getCameraDistance(camera)).toBeCloseTo(expectedDistance, precision);
}

export function expectControlsUpdated(updateSpy: jest.SpyInstance, times = 1) {
  expect(updateSpy).toHaveBeenCalledTimes(times);
}
