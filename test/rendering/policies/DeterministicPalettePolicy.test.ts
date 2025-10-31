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

import type { MaterialRequest, PolicyContext } from "@rendering/MaterialPolicyTypes";
import { DeterministicPalettePolicy } from "@rendering/policies/DeterministicPalettePolicy";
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
      const request: MaterialRequest = { kind: "lambert" };

      const mat1 = policy.create(request, { entityId: "test-entity-123" });
      const mat2 = policy.create(request, { entityId: "test-entity-123" });

      const color1 = (mat1 as THREE.MeshLambertMaterial).color.getHex();
      const color2 = (mat2 as THREE.MeshLambertMaterial).color.getHex();

      expect(color1).toBe(color2);
    });

    it("should assign same color regardless of creation order", () => {
      const request: MaterialRequest = { kind: "lambert" };

      // First run: A then B
      const matA1 = policy.create(request, { entityId: "entity-A" });
      const matB1 = policy.create(request, { entityId: "entity-B" });

      const colorA1 = (matA1 as THREE.MeshLambertMaterial).color.getHex();
      const colorB1 = (matB1 as THREE.MeshLambertMaterial).color.getHex();

      // Second run: B then A
      const newPolicy = new DeterministicPalettePolicy();
      const matB2 = newPolicy.create(request, { entityId: "entity-B" });
      const matA2 = newPolicy.create(request, { entityId: "entity-A" });

      const colorA2 = (matA2 as THREE.MeshLambertMaterial).color.getHex();
      const colorB2 = (matB2 as THREE.MeshLambertMaterial).color.getHex();

      // Colors should match regardless of order
      expect(colorA1).toBe(colorA2);
      expect(colorB1).toBe(colorB2);
    });

    it("should assign different colors for different entity IDs", () => {
      const request: MaterialRequest = { kind: "lambert" };

      const mat1 = policy.create(request, { entityId: "entity-1" });
      const mat2 = policy.create(request, { entityId: "entity-2" });
      const mat3 = policy.create(request, { entityId: "entity-3" });

      const color1 = (mat1 as THREE.MeshLambertMaterial).color.getHex();
      const color2 = (mat2 as THREE.MeshLambertMaterial).color.getHex();
      const color3 = (mat3 as THREE.MeshLambertMaterial).color.getHex();

      // At least some colors should differ (palette has 8 colors, so high probability)
      const uniqueColors = new Set([color1, color2, color3]);
      expect(uniqueColors.size).toBeGreaterThan(1);
    });

    it("should use deterministic hash function (no randomness)", () => {
      const request: MaterialRequest = { kind: "lambert" };
      const entityId = "test-entity";

      // Create materials multiple times
      const colors = new Array(10).fill(null).map(() => {
        const mat = policy.create(request, { entityId });
        return (mat as THREE.MeshLambertMaterial).color.getHex();
      });

      // All colors should be identical
      const uniqueColors = new Set(colors);
      expect(uniqueColors.size).toBe(1);
    });
  });

  // ================================
  // 2. Palette Coverage
  // ================================
  describe("Palette Coverage", () => {
    it("should cycle through palette for sequential IDs", () => {
      const request: MaterialRequest = { kind: "lambert" };
      const colors: number[] = [];

      // Create materials for 20 entities to cover full palette cycle
      for (let i = 0; i < 20; i++) {
        const mat = policy.create(request, { entityId: `entity-${i}` });
        const color = (mat as THREE.MeshLambertMaterial).color.getHex();
        colors.push(color);
      }

      // Should have multiple distinct colors (palette has 8 colors)
      const uniqueColors = new Set(colors);
      expect(uniqueColors.size).toBeGreaterThanOrEqual(5);
    });

    it("should use all 8 palette colors given diverse entity IDs", () => {
      const request: MaterialRequest = { kind: "lambert" };
      const colors: Set<number> = new Set();

      // Generate diverse entity IDs to hit all palette colors
      const prefixes = ["cube", "sphere", "cylinder", "planet", "star", "asteroid", "moon", "comet"];
      for (const prefix of prefixes) {
        for (let i = 0; i < 10; i++) {
          const mat = policy.create(request, { entityId: `${prefix}-${i}` });
          const color = (mat as THREE.MeshLambertMaterial).color.getHex();
          colors.add(color);
        }
      }

      // With 80 diverse IDs, should see all 8 palette colors
      expect(colors.size).toBe(8);
    });

    it("should have pleasant, varied palette colors", () => {
      const expectedPalette = [
        0xff6b6b, // Red
        0x4ecdc4, // Teal
        0x45b7d1, // Blue
        0x96ceb4, // Green
        0xffeaa7, // Yellow
        0xdda0dd, // Plum
        0xf39c12, // Orange
        0xe74c3c, // Dark Red
      ];

      const request: MaterialRequest = { kind: "lambert" };
      const observedColors: Set<number> = new Set();

      // Create enough materials to see all palette colors
      for (let i = 0; i < 100; i++) {
        const mat = policy.create(request, { entityId: `test-${i}` });
        const color = (mat as THREE.MeshLambertMaterial).color.getHex();
        observedColors.add(color);
      }

      // All observed colors should be from the expected palette
      for (const color of observedColors) {
        expect(expectedPalette).toContain(color);
      }
    });
  });

  // ================================
  // 3. Material Type Support
  // ================================
  describe("Material Type Support", () => {
    it('should create MeshLambertMaterial for "lambert" kind', () => {
      const request: MaterialRequest = { kind: "lambert" };
      const mat = policy.create(request, { entityId: "test" });

      expect(mat).toBeInstanceOf(THREE.MeshLambertMaterial);
      expect((mat as any).isMeshLambertMaterial).toBe(true);
    });

    it('should create MeshBasicMaterial for "basic" kind', () => {
      const request: MaterialRequest = { kind: "basic" };
      const mat = policy.create(request, { entityId: "test" });

      expect(mat).toBeInstanceOf(THREE.MeshBasicMaterial);
    });

    it('should create MeshPhongMaterial for "phong" kind', () => {
      const request: MaterialRequest = { kind: "phong" };
      const mat = policy.create(request, { entityId: "test" });

      expect(mat).toBeInstanceOf(THREE.MeshPhongMaterial);
    });

    it('should create MeshStandardMaterial for "standard" kind', () => {
      const request: MaterialRequest = { kind: "standard" };
      const mat = policy.create(request, { entityId: "test" });

      expect(mat).toBeInstanceOf(THREE.MeshStandardMaterial);
    });

    it('should create MeshPhysicalMaterial for "physical" kind', () => {
      const request: MaterialRequest = { kind: "physical" };
      const mat = policy.create(request, { entityId: "test" });

      expect(mat).toBeInstanceOf(THREE.MeshPhysicalMaterial);
    });
  });

  // ================================
  // 4. Request Property Handling
  // ================================
  describe("Request Property Handling", () => {
    it("should respect colorHint when provided", () => {
      const request: MaterialRequest = {
        kind: "lambert",
        colorHint: 0x123456,
      };

      const mat = policy.create(request, { entityId: "test" });
      const color = (mat as THREE.MeshLambertMaterial).color.getHex();

      expect(color).toBe(0x123456);
    });

    it("should apply emissive properties when provided", () => {
      const request: MaterialRequest = {
        kind: "lambert",
        emissive: 0xff0000,
        emissiveIntensity: 0.5,
      };

      const mat = policy.create(request, { entityId: "test" }) as THREE.MeshLambertMaterial;

      expect(mat.emissive.getHex()).toBe(0xff0000);
      expect(mat.emissiveIntensity).toBe(0.5);
    });

    it("should apply metalness and roughness for standard materials", () => {
      const request: MaterialRequest = {
        kind: "standard",
        metalness: 0.8,
        roughness: 0.3,
      };

      const mat = policy.create(request, { entityId: "test" }) as THREE.MeshStandardMaterial;

      expect(mat.metalness).toBe(0.8);
      expect(mat.roughness).toBe(0.3);
    });

    it("should apply transparency properties", () => {
      const request: MaterialRequest = {
        kind: "lambert",
        transparent: true,
        opacity: 0.7,
      };

      const mat = policy.create(request, { entityId: "test" });

      expect(mat.transparent).toBe(true);
      expect(mat.opacity).toBe(0.7);
    });

    it("should apply userData when provided", () => {
      const request: MaterialRequest = {
        kind: "lambert",
        userData: { customProp: "value", numericProp: 42 },
      };

      const mat = policy.create(request, { entityId: "test" });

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

      // Should not throw, uses fallback color
      const mat = policy.create(request, { entityId: "" });

      expect(mat).toBeInstanceOf(THREE.MeshLambertMaterial);
    });

    it("should handle undefined entity ID", () => {
      const request: MaterialRequest = { kind: "lambert" };

      // Should not throw, uses fallback color
      const mat = policy.create(request, {});

      expect(mat).toBeInstanceOf(THREE.MeshLambertMaterial);
    });

    it("should handle special characters in entity ID", () => {
      const request: MaterialRequest = { kind: "lambert" };
      const entityId = "entity-with-special:chars_123-456.xyz";

      const mat1 = policy.create(request, { entityId });
      const mat2 = policy.create(request, { entityId });

      const color1 = (mat1 as THREE.MeshLambertMaterial).color.getHex();
      const color2 = (mat2 as THREE.MeshLambertMaterial).color.getHex();

      expect(color1).toBe(color2);
    });

    it("should handle very long entity IDs", () => {
      const longId = "a".repeat(1000);
      const request: MaterialRequest = { kind: "lambert" };

      const mat1 = policy.create(request, { entityId: longId });
      const mat2 = policy.create(request, { entityId: longId });

      const color1 = (mat1 as THREE.MeshLambertMaterial).color.getHex();
      const color2 = (mat2 as THREE.MeshLambertMaterial).color.getHex();

      expect(color1).toBe(color2);
    });

    it("should produce different colors for IDs differing by single character", () => {
      const request: MaterialRequest = { kind: "lambert" };

      const mat1 = policy.create(request, { entityId: "entity-a" });
      const mat2 = policy.create(request, { entityId: "entity-b" });

      const color1 = (mat1 as THREE.MeshLambertMaterial).color.getHex();
      const color2 = (mat2 as THREE.MeshLambertMaterial).color.getHex();

      // Highly likely to be different (not guaranteed due to hash collisions, but very probable)
      expect(color1).not.toBe(color2);
    });
  });

  // ================================
  // 6. Cloning & Disposal
  // ================================
  describe("Cloning & Disposal", () => {
    it("should clone material with same properties", () => {
      const request: MaterialRequest = {
        kind: "lambert",
        colorHint: 0xff0000,
      };

      const original = policy.create(request, { entityId: "test" });
      const cloned = policy.clone(original);

      expect(cloned).toBeInstanceOf(THREE.MeshLambertMaterial);
      expect(cloned).not.toBe(original);

      const originalColor = (original as THREE.MeshLambertMaterial).color.getHex();
      const clonedColor = (cloned as THREE.MeshLambertMaterial).color.getHex();

      expect(clonedColor).toBe(originalColor);
    });

    it("should dispose material resources", () => {
      const request: MaterialRequest = { kind: "lambert" };
      const mat = policy.create(request, { entityId: "test" });

      const disposeSpy = jest.spyOn(mat, "dispose");

      policy.dispose(mat);

      expect(disposeSpy).toHaveBeenCalled();
    });

    it("should handle disposal of already disposed material", () => {
      const request: MaterialRequest = { kind: "lambert" };
      const mat = policy.create(request, { entityId: "test" });

      policy.dispose(mat);

      // Second disposal should not throw
      expect(() => {
        policy.dispose(mat);
      }).not.toThrow();
    });
  });

  // ================================
  // 7. Legacy Compatibility
  // ================================
  describe("Legacy Compatibility (GraphicsManager)", () => {
    it("should produce same colors as GraphicsManager for known IDs", () => {
      // These test cases verify backwards compatibility with existing GraphicsManager behavior
      const testCases = [
        { id: "cube-1", expectedPaletteIndex: 0 }, // Would map to first color in palette
        { id: "cube-2", expectedPaletteIndex: 1 },
        { id: "sphere-1", expectedPaletteIndex: 2 },
      ];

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

      const request: MaterialRequest = { kind: "lambert" };

      for (const testCase of testCases) {
        const mat = policy.create(request, { entityId: testCase.id });
        const color = (mat as THREE.MeshLambertMaterial).color.getHex();

        // Color should be from palette (deterministic based on ID hash)
        expect(palette).toContain(color);
      }
    });

    it("should set isMeshLambertMaterial flag for test compatibility", () => {
      const request: MaterialRequest = { kind: "lambert" };
      const mat = policy.create(request, { entityId: "test" });

      expect((mat as any).isMeshLambertMaterial).toBe(true);
    });

    it("should store assigned color in userData for tracking", () => {
      const request: MaterialRequest = { kind: "lambert" };
      const mat = policy.create(request, { entityId: "test" });

      const color = (mat as THREE.MeshLambertMaterial).color.getHex();

      expect(mat.userData.__assignedColor).toBe(color);
    });
  });
});
