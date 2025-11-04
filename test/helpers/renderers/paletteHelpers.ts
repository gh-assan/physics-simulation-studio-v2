/**
 * Test helpers for DeterministicPalettePolicy tests
 */

import type { MaterialRequest, PolicyContext } from "@rendering/MaterialPolicyTypes";
import type { DeterministicPalettePolicy } from "@rendering/policies/DeterministicPalettePolicy";
import * as THREE from "three";

// Standard palette used by DeterministicPalettePolicy
export const STANDARD_PALETTE = [
  0xff6b6b, // Red
  0x4ecdc4, // Teal
  0x45b7d1, // Blue
  0x96ceb4, // Green
  0xffeaa7, // Yellow
  0xdda0dd, // Plum
  0xf39c12, // Orange
  0xe74c3c, // Dark Red
];

// ============================================================================
// Material Creation Helpers
// ============================================================================

export function createMaterial(policy: DeterministicPalettePolicy, entityId: string, kind: MaterialRequest["kind"] = "lambert"): THREE.Material {
  const request: MaterialRequest = { kind };
  return policy.create(request, { entityId });
}

export function createMaterialWithRequest(policy: DeterministicPalettePolicy, entityId: string, request: MaterialRequest): THREE.Material {
  return policy.create(request, { entityId });
}

// ============================================================================
// Color Extraction Helpers
// ============================================================================

export function getColor(material: THREE.Material): number {
  return (material as THREE.MeshLambertMaterial).color.getHex();
}

export function getColors(materials: THREE.Material[]): number[] {
  return materials.map((mat) => getColor(mat));
}

export function getUniqueColors(materials: THREE.Material[]): Set<number> {
  return new Set(getColors(materials));
}

// ============================================================================
// Color Assertion Helpers
// ============================================================================

export function expectSameColor(mat1: THREE.Material, mat2: THREE.Material) {
  expect(getColor(mat1)).toBe(getColor(mat2));
}

export function expectDifferentColors(mat1: THREE.Material, mat2: THREE.Material) {
  expect(getColor(mat1)).not.toBe(getColor(mat2));
}

export function expectColorToBe(material: THREE.Material, expectedColor: number) {
  expect(getColor(material)).toBe(expectedColor);
}

export function expectColorInPalette(material: THREE.Material, palette = STANDARD_PALETTE) {
  expect(palette).toContain(getColor(material));
}

export function expectAllColorsInPalette(materials: THREE.Material[], palette = STANDARD_PALETTE) {
  const colors = getColors(materials);
  for (const color of colors) {
    expect(palette).toContain(color);
  }
}

export function expectUniqueColorCount(materials: THREE.Material[], expectedCount: number) {
  const uniqueColors = getUniqueColors(materials);
  expect(uniqueColors.size).toBe(expectedCount);
}

export function expectMinimumUniqueColors(materials: THREE.Material[], minCount: number) {
  const uniqueColors = getUniqueColors(materials);
  expect(uniqueColors.size).toBeGreaterThanOrEqual(minCount);
}

// ============================================================================
// Material Type Assertion Helpers
// ============================================================================

export function expectMaterialType(material: THREE.Material, expectedType: new (...args: any[]) => THREE.Material) {
  expect(material).toBeInstanceOf(expectedType);
}

export function expectLambertMaterial(material: THREE.Material) {
  expectMaterialType(material, THREE.MeshLambertMaterial);
  expect((material as any).isMeshLambertMaterial).toBe(true);
}

export function expectBasicMaterial(material: THREE.Material) {
  expectMaterialType(material, THREE.MeshBasicMaterial);
}

export function expectPhongMaterial(material: THREE.Material) {
  expectMaterialType(material, THREE.MeshPhongMaterial);
}

export function expectStandardMaterial(material: THREE.Material) {
  expectMaterialType(material, THREE.MeshStandardMaterial);
}

export function expectPhysicalMaterial(material: THREE.Material) {
  expectMaterialType(material, THREE.MeshPhysicalMaterial);
}

// ============================================================================
// Material Property Assertion Helpers
// ============================================================================

export function expectEmissiveProperties(material: THREE.Material, color: number, intensity: number) {
  const mat = material as THREE.MeshLambertMaterial;
  expect(mat.emissive.getHex()).toBe(color);
  expect(mat.emissiveIntensity).toBe(intensity);
}

export function expectTransparencyProperties(material: THREE.Material, transparent: boolean, opacity: number) {
  expect(material.transparent).toBe(transparent);
  expect(material.opacity).toBe(opacity);
}

export function expectMetalnessRoughness(material: THREE.Material, metalness: number, roughness: number) {
  const mat = material as THREE.MeshStandardMaterial;
  expect(mat.metalness).toBe(metalness);
  expect(mat.roughness).toBe(roughness);
}

export function expectAssignedColorInUserData(material: THREE.Material) {
  const color = getColor(material);
  expect(material.userData.__assignedColor).toBe(color);
}

// ============================================================================
// Batch Material Generation Helpers
// ============================================================================

export function createMaterialsWithIds(policy: DeterministicPalettePolicy, entityIds: string[], kind: MaterialRequest["kind"] = "lambert"): THREE.Material[] {
  return entityIds.map((id) => createMaterial(policy, id, kind));
}

export function createMaterialsWithPrefix(policy: DeterministicPalettePolicy, prefix: string, count: number, kind: MaterialRequest["kind"] = "lambert"): THREE.Material[] {
  const ids = Array.from({ length: count }, (_, i) => `${prefix}-${i}`);
  return createMaterialsWithIds(policy, ids, kind);
}
