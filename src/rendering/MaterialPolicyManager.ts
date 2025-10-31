/**
 * @file MaterialPolicyManager.ts
 * @description Strategy-pattern manager for material creation
 *
 * Replaces hard-coded material logic in GraphicsManager with pluggable policies.
 * Supports:
 * - Global policy (default for all materials)
 * - Scoped policies (plugin-specific overrides)
 * - Explicit policy selection per material
 * - Policy switching with event notification
 *
 * Phase: 32 Task, Phase 2.A
 */

import type * as THREE from "three";
import type { MaterialCreationOptions, MaterialPolicy, MaterialRequest, PolicyChangeEvent, PolicyContext, Unsubscribe } from "./MaterialPolicyTypes";
import { DeterministicPalettePolicy } from "./policies/DeterministicPalettePolicy";

/**
 * Policy change event handler type.
 */
type PolicyChangeHandler = (event: PolicyChangeEvent) => void;

/**
 * Material Policy Manager
 *
 * Manages material creation strategies and provides centralized material lifecycle.
 *
 * Features:
 * - Policy registration and switching
 * - Plugin-scoped policies (e.g., solar-system:* → custom policy)
 * - Material tracking for automatic disposal
 * - Event notification for policy changes
 *
 * @example
 * ```typescript
 * const manager = new MaterialPolicyManager();
 *
 * // Use default deterministic palette
 * const mat1 = manager.create({ kind: 'lambert' }, { entityId: 'cube-1' });
 *
 * // Register custom policy
 * manager.registerPolicy('neutral', new NeutralPolicy());
 * manager.setGlobalPolicy('neutral');
 *
 * // Scoped policy for plugin
 * manager.registerScopedPolicy('solar-system', solarPolicy);
 * const earth = manager.create({ kind: 'lambert' }, { entityId: 'solar-system:earth' });
 * ```
 */
export class MaterialPolicyManager {
  /** Registry of available policies by name */
  private readonly _policies: Map<string, MaterialPolicy> = new Map();

  /** Current global policy name */
  private _globalPolicyName = "default";

  /** Plugin-scoped policies (namespace → policy) */
  private readonly _scopedPolicies: Map<string, MaterialPolicy> = new Map();

  /** Materials created by this manager (for tracking/disposal) */
  private readonly _managedMaterials: Set<THREE.Material> = new Set();

  /** Policy change event handlers */
  private readonly _policyChangeHandlers: Set<PolicyChangeHandler> = new Set();

  /** Disposed flag to prevent use after disposal */
  private _isDisposed = false;

  constructor() {
    // Register default deterministic palette policy
    const defaultPolicy = new DeterministicPalettePolicy();
    this._policies.set("default", defaultPolicy);
  }

  // ================================
  // Policy Registration
  // ================================

  /**
   * Register a material policy.
   *
   * @param name - Unique policy identifier
   * @param policy - Policy implementation
   * @throws Error if policy already registered
   */
  registerPolicy(name: string, policy: MaterialPolicy): void {
    this._checkDisposed();

    if (!name || name.trim() === "") {
      throw new Error("Policy name cannot be empty");
    }

    if (this._policies.has(name)) {
      throw new Error(`Policy "${name}" is already registered`);
    }

    this._policies.set(name, policy);
  }

  /**
   * Register a plugin-scoped policy.
   * Materials for entities with matching namespace prefix will use this policy.
   *
   * @param namespace - Plugin namespace (e.g., "solar-system")
   * @param policy - Policy implementation
   *
   * @example
   * ```typescript
   * manager.registerScopedPolicy('solar-system', solarPolicy);
   * // entityId: "solar-system:earth" → uses solarPolicy
   * // entityId: "rigid-body:cube" → uses global policy
   * ```
   */
  registerScopedPolicy(namespace: string, policy: MaterialPolicy): void {
    this._checkDisposed();

    if (!namespace || namespace.trim() === "") {
      throw new Error("Namespace cannot be empty");
    }

    this._scopedPolicies.set(namespace, policy);
  }

  /**
   * Unregister a policy.
   * Cannot unregister the currently active global policy.
   *
   * @param name - Policy name to remove
   * @throws Error if attempting to remove active global policy
   */
  unregisterPolicy(name: string): void {
    this._checkDisposed();

    if (name === this._globalPolicyName) {
      throw new Error("Cannot unregister the currently active global policy");
    }

    this._policies.delete(name);
  }

  /**
   * Check if a policy is registered.
   *
   * @param name - Policy name
   * @returns true if policy exists
   */
  hasPolicy(name: string): boolean {
    return this._policies.has(name);
  }

  /**
   * Get all registered policy names.
   *
   * @returns Array of policy names
   */
  getPolicyNames(): string[] {
    return Array.from(this._policies.keys());
  }

  // ================================
  // Global Policy Management
  // ================================

  /**
   * Set the global default policy.
   * Emits policy change event to all listeners.
   *
   * @param name - Policy name
   * @throws Error if policy not found
   */
  setGlobalPolicy(name: string): void {
    this._checkDisposed();

    if (!this._policies.has(name)) {
      throw new Error(`Policy "${name}" not found`);
    }

    const previousPolicy = this._globalPolicyName;
    this._globalPolicyName = name;

    // Emit policy change event
    this._emitPolicyChange({
      previousPolicy,
      newPolicy: name,
      timestamp: Date.now(),
    });
  }

  /**
   * Get the current global policy name.
   *
   * @returns Current global policy name
   */
  getGlobalPolicyName(): string {
    return this._globalPolicyName;
  }

  /**
   * Subscribe to policy change events.
   *
   * @param handler - Event handler
   * @returns Unsubscribe function
   */
  onPolicyChange(handler: PolicyChangeHandler): Unsubscribe {
    this._policyChangeHandlers.add(handler);
    return () => this._policyChangeHandlers.delete(handler);
  }

  // ================================
  // Material Creation
  // ================================

  /**
   * Create a material using the appropriate policy.
   *
   * Policy selection order:
   * 1. Explicit policyName in options
   * 2. Scoped policy matching entity namespace
   * 3. Global default policy
   *
   * @param request - Material properties
   * @param options - Creation context and options
   * @returns Created material
   * @throws Error if specified policy not found
   */
  create(request: MaterialRequest, options?: MaterialCreationOptions): THREE.Material {
    this._checkDisposed();

    // Determine which policy to use
    const policy = this._resolvePolicy(options);

    // Create material
    const material = policy.create(request, options || {});

    // Track for disposal if requested (default: true)
    const trackForDisposal = options?.trackForDisposal ?? true;
    if (trackForDisposal) {
      this._managedMaterials.add(material);
    }

    return material;
  }

  /**
   * Clone a material using the global policy.
   *
   * @param material - Material to clone
   * @returns Cloned material
   */
  clone(material: THREE.Material): THREE.Material {
    this._checkDisposed();

    const policy = this._policies.get(this._globalPolicyName)!;
    const cloned = policy.clone(material);

    // Track cloned material
    this._managedMaterials.add(cloned);

    return cloned;
  }

  /**
   * Dispose of a single material using the global policy.
   * Removes from tracking set.
   *
   * @param material - Material to dispose
   */
  disposeMaterial(material: THREE.Material): void {
    if (!material) return;

    const policy = this._policies.get(this._globalPolicyName)!;
    policy.dispose(material);

    this._managedMaterials.delete(material);
  }

  /**
   * Dispose of all managed materials and cleanup resources.
   * Safe to call multiple times.
   */
  dispose(): void {
    if (this._isDisposed) return;

    // Dispose all managed materials
    for (const material of this._managedMaterials) {
      const policy = this._policies.get(this._globalPolicyName)!;
      policy.dispose(material);
    }

    this._managedMaterials.clear();
    this._policyChangeHandlers.clear();

    this._isDisposed = true;
  }

  // ================================
  // Private Methods
  // ================================

  /**
   * Resolve which policy to use for material creation.
   *
   * @param options - Creation options
   * @returns Policy to use
   * @throws Error if specified policy not found or invalid
   */
  private _resolvePolicy(options?: MaterialCreationOptions): MaterialPolicy {
    // 1. Explicit policy name
    if (options?.policyName !== undefined) {
      if (options.policyName === "" || options.policyName.trim() === "") {
        throw new Error("Policy name cannot be empty");
      }

      const policy = this._policies.get(options.policyName);
      if (!policy) {
        throw new Error(`Policy "${options.policyName}" not found`);
      }
      return policy;
    }

    // 2. Scoped policy matching entity namespace
    if (options?.entityId) {
      const namespace = this._extractNamespace(options.entityId);
      if (namespace && this._scopedPolicies.has(namespace)) {
        return this._scopedPolicies.get(namespace)!;
      }
    }

    // 3. Global default policy
    return this._policies.get(this._globalPolicyName)!;
  }

  /**
   * Extract plugin namespace from entity ID.
   *
   * @param entityId - Entity ID (e.g., "solar-system:earth")
   * @returns Namespace or null if no separator
   */
  private _extractNamespace(entityId: string): string | null {
    const separatorIndex = entityId.indexOf(":");
    if (separatorIndex === -1) return null;

    return entityId.substring(0, separatorIndex);
  }

  /**
   * Emit policy change event to all handlers.
   * Catches handler errors to prevent one bad handler from affecting others.
   *
   * @param event - Policy change event
   */
  private _emitPolicyChange(event: PolicyChangeEvent): void {
    for (const handler of this._policyChangeHandlers) {
      try {
        handler(event);
      } catch (_error) {
        // Silently ignore handler errors to prevent one bad handler from breaking others
        // Handlers should implement their own error handling
      }
    }
  }

  /**
   * Check if manager has been disposed.
   *
   * @throws Error if disposed
   */
  private _checkDisposed(): void {
    if (this._isDisposed) {
      throw new Error("MaterialPolicyManager has been disposed");
    }
  }
}
