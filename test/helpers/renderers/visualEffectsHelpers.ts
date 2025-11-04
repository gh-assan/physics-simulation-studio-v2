/**
 * @file visualEffectsHelpers.ts
 * @description Test helpers for VisualEffectsBus tests
 */

import * as THREE from "three";

// ================================
// Mesh Creation Helpers
// ================================

export function createTestMesh(id: string, emissiveColor = 0x000000): THREE.Mesh {
  const mesh = new THREE.Mesh();
  mesh.material = new THREE.MeshLambertMaterial({ emissive: emissiveColor });
  mesh.userData.registryId = id;
  return mesh;
}

export function createTestMeshes(ids: string[]): THREE.Mesh[] {
  return ids.map((id) => createTestMesh(id));
}

// ================================
// Material Property Helpers
// ================================

export function getEmissive(mesh: THREE.Mesh): number {
  const material = mesh.material as THREE.MeshLambertMaterial;
  return material.emissive.getHex();
}

export function expectEmissive(mesh: THREE.Mesh, expectedColor: number) {
  expect(getEmissive(mesh)).toBe(expectedColor);
}

export function expectEmissiveNonZero(mesh: THREE.Mesh) {
  expect(getEmissive(mesh)).toBeGreaterThan(0);
}

// ================================
// Handler Helpers
// ================================

export function createMockHandler(): jest.Mock {
  return jest.fn();
}

export function createTrackingHandler(tracker: number[], id: number): jest.Mock {
  return jest.fn(() => tracker.push(id));
}

export function createFailingHandler(errorMessage = "Handler error"): jest.Mock {
  return jest.fn(() => {
    throw new Error(errorMessage);
  });
}

// ================================
// Assertion Helpers
// ================================

export function expectHandlerCalled(handler: jest.Mock, times = 1) {
  expect(handler).toHaveBeenCalledTimes(times);
}

export function expectHandlerNotCalled(handler: jest.Mock) {
  expect(handler).not.toHaveBeenCalled();
}

export function expectHandlerCalledWith(handler: jest.Mock, payload: Record<string, any>) {
  expect(handler).toHaveBeenCalledWith(payload);
}
