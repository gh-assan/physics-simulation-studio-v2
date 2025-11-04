/**
 * @file MaterialPolicyManager.test.ts
 * @description Comprehensive tests for MaterialPolicyManager - strategy pattern for material creation
 *
 * Test Coverage:
 * 1. Policy Registration & Management
 * 2. Material Creation with Policies
 * 3. Global Policy Switching
 * 4. Scoped Policies (Plugin-specific)
 * 5. Policy Fallbacks & Error Handling
 * 6. Material Cloning & Disposal
 * 7. Context-aware Material Creation
 *
 * Phase: 32 Task, Phase 2.A - RED Phase (TDD)
 */

import { MaterialPolicyManager } from "@rendering/MaterialPolicyManager";
import type { MaterialRequest } from "@rendering/MaterialPolicyTypes";
import { createMockPolicy, createTestContext, createTestRequest, expectMaterialType, expectPolicyToHaveBeenCalledWith } from "@test/helpers/renderers/materialPolicyHelpers";
import * as THREE from "three";

describe("MaterialPolicyManager", () => {
  let manager: MaterialPolicyManager;

  beforeEach(() => {
    manager = new MaterialPolicyManager();
  });

  afterEach(() => {
    manager.dispose();
  });

  // ================================
  // 1. Policy Registration & Management
  // ================================
  describe("Policy Registration & Management", () => {
    it("should register a custom policy", () => {
      const mockPolicy = createMockPolicy("test-policy");
      manager.registerPolicy("test-policy", mockPolicy);
      expect(manager.hasPolicy("test-policy")).toBe(true);
    });

    it("should throw on duplicate policy registration", () => {
      const mockPolicy = createMockPolicy("duplicate");
      manager.registerPolicy("duplicate", mockPolicy);
      expect(() => manager.registerPolicy("duplicate", mockPolicy)).toThrow(/already registered/i);
    });

    it("should unregister a policy", () => {
      const mockPolicy = createMockPolicy("removable");
      manager.registerPolicy("removable", mockPolicy);
      expect(manager.hasPolicy("removable")).toBe(true);

      manager.unregisterPolicy("removable");
      expect(manager.hasPolicy("removable")).toBe(false);
    });

    it("should return all registered policy names", () => {
      manager.registerPolicy("p1", createMockPolicy("p1"));
      manager.registerPolicy("p2", createMockPolicy("p2"));

      const names = manager.getPolicyNames();
      expect(names).toContain("p1");
      expect(names).toContain("p2");
      expect(names.length).toBeGreaterThanOrEqual(2);
    });

    it("should have a default policy on initialization", () => {
      expect(manager.hasPolicy("default")).toBe(true);
    });
  });

  // ================================
  // 2. Material Creation with Policies
  // ================================
  describe("Material Creation with Policies", () => {
    it("should create material using default policy", () => {
      const material = manager.create(createTestRequest({ kind: "lambert", colorHint: 0xff0000 }));
      expectMaterialType(material, THREE.Material);
    });

    it("should create material using specified policy", () => {
      const mockCreate = jest.fn(() => new THREE.MeshBasicMaterial({ color: 0x00ff00 }));
      manager.registerPolicy("custom", createMockPolicy("custom", { createFn: mockCreate }));

      const material = manager.create(createTestRequest({ kind: "basic", colorHint: 0xff0000 }), { policyName: "custom" });

      expectPolicyToHaveBeenCalledWith(mockCreate, { kind: "basic", colorHint: 0xff0000 });
      expectMaterialType(material, THREE.MeshBasicMaterial);
    });

    it("should pass entity context to policy create method", () => {
      const mockCreate = jest.fn(() => new THREE.MeshLambertMaterial());
      manager.registerPolicy("context-aware", createMockPolicy("context-aware", { createFn: mockCreate }));

      const context = createTestContext({ entityId: "test-entity-123", tags: ["planet", "celestial"] });
      manager.create(createTestRequest(), { ...context, policyName: "context-aware" });

      expectPolicyToHaveBeenCalledWith(mockCreate, { kind: "lambert" }, { entityId: "test-entity-123", tags: ["planet", "celestial"] });
    });

    it("should throw when creating with non-existent policy", () => {
      expect(() => manager.create(createTestRequest(), { policyName: "non-existent" })).toThrow(/policy.*not found/i);
    });

    it("should create materials with different kinds", () => {
      const kinds: Array<MaterialRequest["kind"]> = ["basic", "lambert", "phong", "standard", "physical"];
      for (const kind of kinds) {
        expectMaterialType(manager.create(createTestRequest({ kind })), THREE.Material);
      }
    });
  });

  // ================================
  // 3. Global Policy Switching
  // ================================
  describe("Global Policy Switching", () => {
    it("should switch global policy and use it for subsequent creates", () => {
      const mockCreate = jest.fn(() => new THREE.MeshBasicMaterial({ color: 0x0000ff }));
      manager.registerPolicy("new-global", createMockPolicy("new-global", { createFn: mockCreate }));
      manager.setGlobalPolicy("new-global");

      manager.create(createTestRequest({ kind: "basic" }));
      expect(mockCreate).toHaveBeenCalled();
    });

    it("should return current global policy name", () => {
      expect(manager.getGlobalPolicyName()).toBe("default");

      manager.registerPolicy("test-global", createMockPolicy("test-global"));
      manager.setGlobalPolicy("test-global");

      expect(manager.getGlobalPolicyName()).toBe("test-global");
    });

    it("should throw when setting non-existent policy as global", () => {
      expect(() => manager.setGlobalPolicy("non-existent")).toThrow(/policy.*not found/i);
    });
  });

  // ================================
  // 4. Scoped Policies (Plugin-specific)
  // ================================
  describe("Scoped Policies (Plugin-specific)", () => {
    it("should create scoped policy for plugin namespace", () => {
      const scopedCreate = jest.fn(() => new THREE.MeshPhongMaterial());
      manager.registerScopedPolicy("solar-system", createMockPolicy("solar-system-scoped", { createFn: scopedCreate }));

      manager.create(createTestRequest({ kind: "phong" }), createTestContext({ entityId: "solar-system:earth" }));
      expect(scopedCreate).toHaveBeenCalled();
    });

    it("should fallback to global policy when entity not in scope", () => {
      const scopedCreate = jest.fn(() => new THREE.MeshPhongMaterial());
      manager.registerScopedPolicy("solar-system", createMockPolicy("solar-scoped", { createFn: scopedCreate }));

      const material = manager.create(createTestRequest(), createTestContext({ entityId: "rigid-body:cube-1" }));

      expect(scopedCreate).not.toHaveBeenCalled();
      expectMaterialType(material, THREE.Material);
    });

    it("should override scoped policy with explicit policy name", () => {
      const scopedCreate = jest.fn(() => new THREE.MeshPhongMaterial());
      const explicitCreate = jest.fn(() => new THREE.MeshBasicMaterial());

      manager.registerScopedPolicy("plugin-a", createMockPolicy("scoped", { createFn: scopedCreate }));
      manager.registerPolicy("explicit", createMockPolicy("explicit", { createFn: explicitCreate }));

      manager.create(createTestRequest({ kind: "basic" }), { entityId: "plugin-a:entity-1", policyName: "explicit" });

      expect(explicitCreate).toHaveBeenCalled();
      expect(scopedCreate).not.toHaveBeenCalled();
    });
  });

  // ================================
  // 5. Policy Fallbacks & Error Handling
  // ================================
  describe("Policy Fallbacks & Error Handling", () => {
    it("should handle policy create throwing error", () => {
      const errorPolicy = createMockPolicy("error-policy", {
        createFn: jest.fn(() => {
          throw new Error("Policy creation failed");
        }),
      });
      manager.registerPolicy("error-policy", errorPolicy);

      expect(() => manager.create(createTestRequest(), { policyName: "error-policy" })).toThrow(/Policy creation failed/i);
    });

    it("should provide default values for missing request properties", () => {
      const createSpy = jest.fn(() => new THREE.MeshLambertMaterial());
      manager.registerPolicy("spy-policy", createMockPolicy("spy-policy", { createFn: createSpy }));

      manager.create(createTestRequest(), { policyName: "spy-policy" });
      expectPolicyToHaveBeenCalledWith(createSpy, { kind: "lambert" });
    });
  });

  // ================================
  // 6. Material Cloning & Disposal
  // ================================
  describe("Material Cloning & Disposal", () => {
    it("should clone material using active policy", () => {
      const originalMaterial = new THREE.MeshLambertMaterial({ color: 0xff0000 });
      const cloneSpy = jest.fn(() => originalMaterial.clone());

      manager.registerPolicy("clone-policy", createMockPolicy("clone-policy", { cloneFn: cloneSpy }));
      manager.setGlobalPolicy("clone-policy");

      const clonedMaterial = manager.clone(originalMaterial);

      expect(cloneSpy).toHaveBeenCalledWith(originalMaterial);
      expectMaterialType(clonedMaterial, THREE.MeshLambertMaterial);
      expect(clonedMaterial).not.toBe(originalMaterial);
    });

    it("should dispose material using active policy", () => {
      const disposeSpy = jest.fn();
      manager.registerPolicy("dispose-policy", createMockPolicy("dispose-policy", { disposeFn: disposeSpy }));
      manager.setGlobalPolicy("dispose-policy");

      const material = new THREE.MeshLambertMaterial();
      manager.disposeMaterial(material);

      expect(disposeSpy).toHaveBeenCalledWith(material);
    });

    it("should dispose all managed materials on manager dispose", () => {
      const material1 = manager.create(createTestRequest({ kind: "lambert" }));
      const material2 = manager.create(createTestRequest({ kind: "basic" }));

      const dispose1Spy = jest.spyOn(material1, "dispose");
      const dispose2Spy = jest.spyOn(material2, "dispose");

      manager.dispose();

      expect(dispose1Spy).toHaveBeenCalled();
      expect(dispose2Spy).toHaveBeenCalled();
    });
  });

  // ================================
  // 7. Context-aware Material Creation
  // ================================
  describe("Context-aware Material Creation", () => {
    it("should pass all context properties to policy", () => {
      const createSpy = jest.fn(() => new THREE.MeshLambertMaterial());
      manager.registerPolicy("context-policy", createMockPolicy("context-policy", { createFn: createSpy }));

      const context = createTestContext({
        entityId: "entity-123",
        tags: ["planet", "interactive"],
        meta: { mass: 5.972e24 },
      });
      manager.create(createTestRequest({ colorHint: 0x00ff00 }), { ...context, policyName: "context-policy" });

      expectPolicyToHaveBeenCalledWith(createSpy, { kind: "lambert", colorHint: 0x00ff00 }, { entityId: "entity-123", tags: ["planet", "interactive"], meta: { mass: 5.972e24 } });
    });

    it("should handle missing context gracefully", () => {
      expectMaterialType(manager.create(createTestRequest()), THREE.Material);
    });

    it("should extract plugin namespace from entityId", () => {
      const createSpy = jest.fn(() => new THREE.MeshLambertMaterial());
      manager.registerScopedPolicy("solar-system", createMockPolicy("namespace-policy", { createFn: createSpy }));

      manager.create(createTestRequest(), createTestContext({ entityId: "solar-system:earth" }));
      expect(createSpy).toHaveBeenCalled();
    });
  });

  // ================================
  // 8. Edge Cases & Boundary Conditions
  // ================================
  describe("Edge Cases & Boundary Conditions", () => {
    it("should handle empty policy name gracefully", () => {
      expect(() => manager.create(createTestRequest(), { policyName: "" })).toThrow();
    });

    it("should handle special characters in entity IDs", () => {
      const material = manager.create(createTestRequest(), createTestContext({ entityId: "plugin:entity-with-special-chars_123-456" }));
      expectMaterialType(material, THREE.Material);
    });

    it("should handle very long entity IDs", () => {
      const material = manager.create(createTestRequest(), createTestContext({ entityId: "a".repeat(1000) }));
      expectMaterialType(material, THREE.Material);
    });

    it("should prevent double disposal", () => {
      const material = manager.create(createTestRequest());
      manager.disposeMaterial(material);

      expect(() => manager.disposeMaterial(material)).not.toThrow();
    });
  });
});
