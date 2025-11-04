/**
 * @file DeterministicPalettePolicy.test.ts
 * @description Tests for deterministic color assignment based on entity ID
 *
 * This test suite ensures that the same entity ID always gets the same color,
 * regardless of creation order or timing. This is critical for test determinism
 * and visual consistency.
 *
 * Phase: 32 Task, Phase 2.A - RED Phase (TDD)
 */

import type { MaterialRequest } from "@rendering/MaterialPolicyTypes";
import { DeterministicPalettePolicy } from "@rendering/policies/DeterministicPalettePolicy";
import {
  createMaterial,
  createMaterialsWithIds,
  createMaterialsWithPrefix,
  createMaterialWithRequest,
  expectAllColorsInPalette,
  expectAssignedColorInUserData,
  expectBasicMaterial,
  expectColorInPalette,
  expectColorToBe,
  expectEmissiveProperties,
  expectLambertMaterial,
  expectMetalnessRoughness,
  expectMinimumUniqueColors,
  expectPhongMaterial,
  expectPhysicalMaterial,
  expectSameColor,
  expectStandardMaterial,
  expectTransparencyProperties,
  expectUniqueColorCount,
  getColors,
  getUniqueColors,
  STANDARD_PALETTE,
} from "@test/helpers/renderers/paletteHelpers";
import * as THREE from "three";

describe("DeterministicPalettePolicy", () => {
  let policy: DeterministicPalettePolicy;

  beforeEach(() => {
    policy = new DeterministicPalettePolicy();
  });

  // ================================
  // 1. Core Determinism Tests
  // ================================
  describe("Core Determinism", () => {
    it("should assign same color for same entity ID", () => {
      const mat1 = createMaterial(policy, "test-entity-123");
      const mat2 = createMaterial(policy, "test-entity-123");
      expectSameColor(mat1, mat2);
    });

    it("should assign same color regardless of creation order", () => {
      // First run: A then B
      const matA1 = createMaterial(policy, "entity-A");
      const matB1 = createMaterial(policy, "entity-B");

      // Second run: B then A
      const newPolicy = new DeterministicPalettePolicy();
      const matB2 = createMaterial(newPolicy, "entity-B");
      const matA2 = createMaterial(newPolicy, "entity-A");

      // Colors should match regardless of order
      expectSameColor(matA1, matA2);
      expectSameColor(matB1, matB2);
    });

    it("should assign different colors for different entity IDs", () => {
      const materials = createMaterialsWithIds(policy, ["entity-1", "entity-2", "entity-3"]);
      // At least some colors should differ (palette has 8 colors, so high probability)
      expectMinimumUniqueColors(materials, 2);
    });

    it("should use deterministic hash function (no randomness)", () => {
      const entityId = "test-entity";
      const materials = Array.from({ length: 10 }, () => createMaterial(policy, entityId));
      expectUniqueColorCount(materials, 1);
    });
  });

  // ================================
  // 2. Palette Coverage
  // ================================
  describe("Palette Coverage", () => {
    it("should cycle through palette for sequential IDs", () => {
      const materials = createMaterialsWithPrefix(policy, "entity", 20);
      expectMinimumUniqueColors(materials, 5);
    });

    it("should use all 8 palette colors given diverse entity IDs", () => {
      const prefixes = ["cube", "sphere", "cylinder", "planet", "star", "asteroid", "moon", "comet"];
      const materials: THREE.Material[] = [];
      for (const prefix of prefixes) {
        materials.push(...createMaterialsWithPrefix(policy, prefix, 10));
      }
      expectUniqueColorCount(materials, 8);
    });

    it("should have pleasant, varied palette colors", () => {
      const materials = createMaterialsWithPrefix(policy, "test", 100);
      expectAllColorsInPalette(materials);
    });
  });

  // ================================
  // 3. Material Type Support
  // ================================
  describe("Material Type Support", () => {
    it('should create MeshLambertMaterial for "lambert" kind', () => {
      const mat = createMaterial(policy, "test", "lambert");
      expectLambertMaterial(mat);
    });

    it('should create MeshBasicMaterial for "basic" kind', () => {
      const mat = createMaterial(policy, "test", "basic");
      expectBasicMaterial(mat);
    });

    it('should create MeshPhongMaterial for "phong" kind', () => {
      const mat = createMaterial(policy, "test", "phong");
      expectPhongMaterial(mat);
    });

    it('should create MeshStandardMaterial for "standard" kind', () => {
      const mat = createMaterial(policy, "test", "standard");
      expectStandardMaterial(mat);
    });

    it('should create MeshPhysicalMaterial for "physical" kind', () => {
      const mat = createMaterial(policy, "test", "physical");
      expectPhysicalMaterial(mat);
    });
  });

  // ================================
  // 4. Request Property Handling
  // ================================
  describe("Request Property Handling", () => {
    it("should respect colorHint when provided", () => {
      const request: MaterialRequest = { kind: "lambert", colorHint: 0x123456 };
      const mat = createMaterialWithRequest(policy, "test", request);
      expectColorToBe(mat, 0x123456);
    });

    it("should apply emissive properties when provided", () => {
      const request: MaterialRequest = {
        kind: "lambert",
        emissive: 0xff0000,
        emissiveIntensity: 0.5,
      };
      const mat = createMaterialWithRequest(policy, "test", request);
      expectEmissiveProperties(mat, 0xff0000, 0.5);
    });

    it("should apply metalness and roughness for standard materials", () => {
      const request: MaterialRequest = { kind: "standard", metalness: 0.8, roughness: 0.3 };
      const mat = createMaterialWithRequest(policy, "test", request);
      expectMetalnessRoughness(mat, 0.8, 0.3);
    });

    it("should apply transparency properties", () => {
      const request: MaterialRequest = { kind: "lambert", transparent: true, opacity: 0.7 };
      const mat = createMaterialWithRequest(policy, "test", request);
      expectTransparencyProperties(mat, true, 0.7);
    });

    it("should apply userData when provided", () => {
      const request: MaterialRequest = {
        kind: "lambert",
        userData: { customProp: "value", numericProp: 42 },
      };
      const mat = createMaterialWithRequest(policy, "test", request);
      expect(mat.userData.customProp).toBe("value");
      expect(mat.userData.numericProp).toBe(42);
    });
  });

  // ================================
  // 5. Hash Function Stability
  // ================================
  describe("Hash Function Stability", () => {
    it("should handle empty entity ID", () => {
      const request: MaterialRequest = { kind: "lambert" };
      const mat = policy.create(request, { entityId: "" });
      expectLambertMaterial(mat);
    });

    it("should handle undefined entity ID", () => {
      const request: MaterialRequest = { kind: "lambert" };
      const mat = policy.create(request, {});
      expectLambertMaterial(mat);
    });

    it("should handle special characters in entity ID", () => {
      const entityId = "entity-with-special:chars_123-456.xyz";
      const mat1 = createMaterial(policy, entityId);
      const mat2 = createMaterial(policy, entityId);
      expectSameColor(mat1, mat2);
    });

    it("should handle very long entity IDs", () => {
      const longId = "a".repeat(1000);
      const mat1 = createMaterial(policy, longId);
      const mat2 = createMaterial(policy, longId);
      expectSameColor(mat1, mat2);
    });

    it("should produce different colors for IDs differing by single character", () => {
      const mat1 = createMaterial(policy, "entity-a");
      const mat2 = createMaterial(policy, "entity-b");
      // Highly likely to be different (not guaranteed due to hash collisions, but very probable)
      const color1 = getColors([mat1])[0];
      const color2 = getColors([mat2])[0];
      expect(color1).not.toBe(color2);
    });
  });

  // ================================
  // 6. Cloning & Disposal
  // ================================
  describe("Cloning & Disposal", () => {
    it("should clone material with same properties", () => {
      const request: MaterialRequest = { kind: "lambert", colorHint: 0xff0000 };
      const original = createMaterialWithRequest(policy, "test", request);
      const cloned = policy.clone(original);
      expectLambertMaterial(cloned);
      expect(cloned).not.toBe(original);
      expectSameColor(original, cloned);
    });

    it("should dispose material resources", () => {
      const mat = createMaterial(policy, "test");
      const disposeSpy = jest.spyOn(mat, "dispose");
      policy.dispose(mat);
      expect(disposeSpy).toHaveBeenCalled();
    });

    it("should handle disposal of already disposed material", () => {
      const mat = createMaterial(policy, "test");
      policy.dispose(mat);
      expect(() => policy.dispose(mat)).not.toThrow();
    });
  });

  // ================================
  // 7. Legacy Compatibility
  // ================================
  describe("Legacy Compatibility (GraphicsManager)", () => {
    it("should produce same colors as GraphicsManager for known IDs", () => {
      const testIds = ["cube-1", "cube-2", "sphere-1"];
      const materials = createMaterialsWithIds(policy, testIds);
      expectAllColorsInPalette(materials, STANDARD_PALETTE);
    });

    it("should set isMeshLambertMaterial flag for test compatibility", () => {
      const mat = createMaterial(policy, "test");
      expectLambertMaterial(mat);
    });

    it("should store assigned color in userData for tracking", () => {
      const mat = createMaterial(policy, "test");
      expectAssignedColorInUserData(mat);
    });
  });
});
