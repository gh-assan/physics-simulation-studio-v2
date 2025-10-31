/**
 * @file DeterministicPalettePolicy.ts
 * @description Deterministic color assignment policy (ported from GraphicsManager)
 *
 * This policy ensures that the same entity ID always receives the same color,
 * regardless of creation order or timing. Critical for test determinism and
 * visual consistency.
 *
 * Hash function and palette ported from:
 * src/core/GraphicsManager.ts (lines 236-260)
 *
 * Phase: 32 Task, Phase 2.A
 */

import * as THREE from "three";
import type { MaterialPolicy, MaterialRequest, PolicyContext } from "../MaterialPolicyTypes";

/**
 * Palette of pleasant, varied colors for deterministic assignment.
 * Matches the original GraphicsManager palette for backwards compatibility.
 */
const PALETTE: readonly number[] = [
  0xff6b6b, // Red
  0x4ecdc4, // Teal
  0x45b7d1, // Blue
  0x96ceb4, // Green
  0xffeaa7, // Yellow
  0xdda0dd, // Plum
  0xf39c12, // Orange
  0xe74c3c, // Dark Red
];

/**
 * Default fallback color when no entity ID is provided.
 */
const DEFAULT_COLOR = 0x808080; // Gray

/**
 * Deterministic color assignment policy.
 *
 * Features:
 * - Same entity ID → same color (always)
 * - Hash-based selection (no randomness)
 * - Palette cycling for variation across entities
 * - Backwards compatible with GraphicsManager
 *
 * @example
 * ```typescript
 * const policy = new DeterministicPalettePolicy();
 *
 * // Same ID = same color
 * const mat1 = policy.create({ kind: 'lambert' }, { entityId: 'cube-1' });
 * const mat2 = policy.create({ kind: 'lambert' }, { entityId: 'cube-1' });
 * // mat1.color === mat2.color (guaranteed)
 * ```
 */
export class DeterministicPalettePolicy implements MaterialPolicy {
  readonly name = "deterministic-palette";

  /**
   * Create a material with deterministic color assignment.
   *
   * Color selection algorithm:
   * 1. If colorHint provided → use it
   * 2. If entityId provided → hash to palette color
   * 3. Otherwise → use default gray
   *
   * @param request - Material properties
   * @param context - Entity context (entityId used for color hash)
   * @returns Three.js Material with assigned color
   */
  create(request: MaterialRequest, context: PolicyContext): THREE.Material {
    // Determine color
    let color: number;
    if (request.colorHint !== undefined) {
      // Explicit color hint takes precedence
      color = typeof request.colorHint === "number" ? request.colorHint : Number.parseInt(request.colorHint.replace("#", ""), 16);
    } else if (context.entityId) {
      // Deterministic color from ID hash
      color = this.getColorForEntity(context.entityId);
    } else {
      // Default fallback
      color = DEFAULT_COLOR;
    }

    // Create material based on kind
    let material: THREE.Material;

    switch (request.kind) {
      case "basic":
        material = new THREE.MeshBasicMaterial({ color });
        break;

      case "lambert":
        material = new THREE.MeshLambertMaterial({ color });
        // Set flag for test compatibility
        (material as any).isMeshLambertMaterial = true;
        break;

      case "phong":
        material = new THREE.MeshPhongMaterial({ color });
        break;

      case "standard":
        material = new THREE.MeshStandardMaterial({
          color,
          metalness: request.metalness ?? 0,
          roughness: request.roughness ?? 1,
        });
        break;

      case "physical":
        material = new THREE.MeshPhysicalMaterial({
          color,
          metalness: request.metalness ?? 0,
          roughness: request.roughness ?? 1,
        });
        break;

      default:
        // Fallback to lambert
        material = new THREE.MeshLambertMaterial({ color });
        (material as any).isMeshLambertMaterial = true;
    }

    // Apply optional properties
    if (request.emissive !== undefined && "emissive" in material) {
      (material as any).emissive = new THREE.Color(request.emissive);
    }

    if (request.emissiveIntensity !== undefined && "emissiveIntensity" in material) {
      (material as any).emissiveIntensity = request.emissiveIntensity;
    }

    if (request.transparent !== undefined) {
      material.transparent = request.transparent;
    }

    if (request.opacity !== undefined) {
      material.opacity = request.opacity;
    }

    if (request.userData) {
      material.userData = { ...material.userData, ...request.userData };
    }

    // Initialize userData if not already present
    if (!material.userData) {
      material.userData = {};
    }

    // Store assigned color in userData for tracking (compatibility with existing tests)
    material.userData.__assignedColor = color;

    return material;
  }

  /**
   * Clone a material using Three.js built-in clone method.
   *
   * @param material - Material to clone
   * @returns Cloned material
   */
  clone(material: THREE.Material): THREE.Material {
    return material.clone();
  }

  /**
   * Dispose of material resources.
   * Safe to call multiple times.
   *
   * @param material - Material to dispose
   */
  dispose(material: THREE.Material): void {
    if (material && typeof material.dispose === "function") {
      material.dispose();
    }
  }

  /**
   * Get deterministic color for an entity ID.
   *
   * Algorithm (ported from GraphicsManager):
   * 1. Hash entity ID using multiplicative hash (hash * 31 + charCode)
   * 2. Modulo by palette size to get index
   * 3. Return palette color at index
   *
   * @param entityId - Entity identifier
   * @returns Hex color from palette
   */
  private getColorForEntity(entityId: string): number {
    if (!entityId || entityId.length === 0) {
      return DEFAULT_COLOR;
    }

    // Hash function (same as GraphicsManager for backwards compatibility)
    let hash = 0;
    for (let i = 0; i < entityId.length; i++) {
      hash = (hash * 31 + entityId.charCodeAt(i)) >>> 0;
    }

    // Modulo to get palette index
    const baseIndex = hash % PALETTE.length;
    return PALETTE[baseIndex];
  }
}
