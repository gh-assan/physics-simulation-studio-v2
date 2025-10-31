/**
 * @file MaterialPolicyTypes.ts
 * @description Type definitions for Material Policy system
 *
 * The Material Policy system replaces hard-coded material creation logic with
 * a strategy pattern, allowing plugins to define custom material appearance while
 * preserving deterministic color assignment and test stability.
 *
 * Phase: 32 Task, Phase 2.A
 */

import type * as THREE from "three";

/**
 * Material kinds supported by the rendering system.
 * Maps to Three.js material classes.
 */
export type MaterialKind = "basic" | "lambert" | "phong" | "standard" | "physical";

/**
 * Request object for material creation.
 * Contains declarative properties for the desired material.
 */
export interface MaterialRequest {
  /** Type of material to create */
  kind: MaterialKind;

  /** Suggested color (hex number or CSS string). Policy may override. */
  colorHint?: number | string;

  /** Emissive color (for glowing effects) */
  emissive?: number;

  /** Emissive intensity (0-1) */
  emissiveIntensity?: number;

  /** Metalness (0-1, standard/physical materials only) */
  metalness?: number;

  /** Roughness (0-1, standard/physical materials only) */
  roughness?: number;

  /** Enable transparency */
  transparent?: boolean;

  /** Opacity (0-1) */
  opacity?: number;

  /** Custom user data to attach to material */
  userData?: Record<string, unknown>;
}

/**
 * Context provided to policy during material creation.
 * Allows policies to make entity-specific decisions.
 */
export interface PolicyContext {
  /** Entity ID (e.g., "solar-system:earth", "rigid-body:cube-1") */
  entityId?: string;

  /** Entity tags for category-based styling */
  tags?: string[];

  /** Additional metadata for policy decisions */
  meta?: Record<string, unknown>;

  /** Explicit policy name to use (overrides default/scoped) */
  policyName?: string;
}

/**
 * Material creation strategy interface.
 * Implementations define how materials are created for entities.
 */
export interface MaterialPolicy {
  /** Unique policy name */
  readonly name: string;

  /**
   * Create a material based on request and context.
   * @param request - Declarative material properties
   * @param context - Entity context for policy decisions
   * @returns Three.js Material instance
   */
  create(request: MaterialRequest, context: PolicyContext): THREE.Material;

  /**
   * Clone an existing material.
   * @param material - Material to clone
   * @returns Cloned material
   */
  clone(material: THREE.Material): THREE.Material;

  /**
   * Dispose of a material and its resources.
   * @param material - Material to dispose
   */
  dispose(material: THREE.Material): void;
}

/**
 * Unsubscribe function for policy change listeners.
 */
export type Unsubscribe = () => void;

/**
 * Event emitted when global policy changes.
 */
export interface PolicyChangeEvent {
  /** Previous policy name */
  previousPolicy: string;

  /** New policy name */
  newPolicy: string;

  /** Timestamp of change */
  timestamp: number;
}

/**
 * Options for material creation.
 * Extends PolicyContext with creation-specific options.
 */
export interface MaterialCreationOptions extends PolicyContext {
  /** Whether to track material for automatic disposal */
  trackForDisposal?: boolean;
}
