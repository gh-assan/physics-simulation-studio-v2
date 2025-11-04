/**
 * @file selectionHelpers.ts
 * @description Test helpers for SelectionService tests
 */

import * as THREE from "three";

// ================================
// Mesh Creation Helpers
// ================================

export function createTestMesh(id: string, materialOptions: Partial<THREE.MeshLambertMaterialParameters> = {}): THREE.Mesh {
  const mesh = new THREE.Mesh();
  mesh.material = new THREE.MeshLambertMaterial({
    emissive: 0x000000,
    emissiveIntensity: 0,
    ...materialOptions,
  });
  mesh.userData.registryId = id;
  return mesh;
}

export function createTestMeshes(ids: string[]): THREE.Mesh[] {
  return ids.map((id) => createTestMesh(id));
}

// ================================
// Material Property Helpers
// ================================

export function getMaterial(mesh: THREE.Mesh): THREE.MeshLambertMaterial {
  return mesh.material as THREE.MeshLambertMaterial;
}

export function getEmissive(mesh: THREE.Mesh): number {
  return getMaterial(mesh).emissive.getHex();
}

export function getEmissiveIntensity(mesh: THREE.Mesh): number {
  return getMaterial(mesh).emissiveIntensity;
}

// ================================
// Assertion Helpers
// ================================

export function expectSelected(service: { isSelected: (id: string) => boolean }, ...ids: string[]) {
  for (const id of ids) {
    expect(service.isSelected(id)).toBe(true);
  }
}

export function expectNotSelected(service: { isSelected: (id: string) => boolean }, ...ids: string[]) {
  for (const id of ids) {
    expect(service.isSelected(id)).toBe(false);
  }
}

export function expectEmissive(mesh: THREE.Mesh, expectedColor: number) {
  expect(getEmissive(mesh)).toBe(expectedColor);
}

export function expectEmissiveIntensity(mesh: THREE.Mesh, expectedIntensity: number) {
  expect(getEmissiveIntensity(mesh)).toBe(expectedIntensity);
}

export function expectOriginalMaterial(mesh: THREE.Mesh, originalEmissive: number, originalIntensity: number) {
  expectEmissive(mesh, originalEmissive);
  expectEmissiveIntensity(mesh, originalIntensity);
}
