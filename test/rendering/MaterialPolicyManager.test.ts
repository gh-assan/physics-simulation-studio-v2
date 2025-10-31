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
import type { MaterialPolicy, MaterialRequest, PolicyContext } from "@rendering/MaterialPolicyTypes";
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
      const mockPolicy: MaterialPolicy = {
        name: "test-policy",
        create: jest.fn(),
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerPolicy("test-policy", mockPolicy);

      expect(manager.hasPolicy("test-policy")).toBe(true);
    });

    it("should throw on duplicate policy registration", () => {
      const mockPolicy: MaterialPolicy = {
        name: "duplicate",
        create: jest.fn(),
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerPolicy("duplicate", mockPolicy);

      expect(() => {
        manager.registerPolicy("duplicate", mockPolicy);
      }).toThrow(/already registered/i);
    });

    it("should unregister a policy", () => {
      const mockPolicy: MaterialPolicy = {
        name: "removable",
        create: jest.fn(),
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerPolicy("removable", mockPolicy);
      expect(manager.hasPolicy("removable")).toBe(true);

      manager.unregisterPolicy("removable");
      expect(manager.hasPolicy("removable")).toBe(false);
    });

    it("should return all registered policy names", () => {
      const policy1: MaterialPolicy = { name: "p1", create: jest.fn(), clone: jest.fn(), dispose: jest.fn() };
      const policy2: MaterialPolicy = { name: "p2", create: jest.fn(), clone: jest.fn(), dispose: jest.fn() };

      manager.registerPolicy("p1", policy1);
      manager.registerPolicy("p2", policy2);

      const names = manager.getPolicyNames();
      expect(names).toContain("p1");
      expect(names).toContain("p2");
      // Should also contain built-in default policy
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
      const request: MaterialRequest = {
        kind: "lambert",
        colorHint: 0xff0000,
      };

      const material = manager.create(request);

      expect(material).toBeInstanceOf(THREE.Material);
      expect(material).not.toBeNull();
    });

    it("should create material using specified policy", () => {
      const mockCreate = jest.fn(() => new THREE.MeshBasicMaterial({ color: 0x00ff00 }));
      const mockPolicy: MaterialPolicy = {
        name: "custom",
        create: mockCreate,
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerPolicy("custom", mockPolicy);

      const request: MaterialRequest = {
        kind: "basic",
        colorHint: 0xff0000,
      };

      const material = manager.create(request, { policyName: "custom" });

      expect(mockCreate).toHaveBeenCalledWith(request, expect.any(Object));
      expect(material).toBeInstanceOf(THREE.MeshBasicMaterial);
    });

    it("should pass entity context to policy create method", () => {
      const mockCreate = jest.fn(() => new THREE.MeshLambertMaterial());
      const mockPolicy: MaterialPolicy = {
        name: "context-aware",
        create: mockCreate,
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerPolicy("context-aware", mockPolicy);

      const request: MaterialRequest = { kind: "lambert" };
      const context: PolicyContext = {
        entityId: "test-entity-123",
        tags: ["planet", "celestial"],
      };

      manager.create(request, { ...context, policyName: "context-aware" });

      expect(mockCreate).toHaveBeenCalledWith(
        request,
        expect.objectContaining({
          entityId: "test-entity-123",
          tags: ["planet", "celestial"],
        })
      );
    });

    it("should throw when creating with non-existent policy", () => {
      const request: MaterialRequest = { kind: "lambert" };

      expect(() => {
        manager.create(request, { policyName: "non-existent" });
      }).toThrow(/policy.*not found/i);
    });

    it("should create materials with different kinds", () => {
      const requests: MaterialRequest[] = [
        { kind: "basic", colorHint: 0xff0000 },
        { kind: "lambert", colorHint: 0x00ff00 },
        { kind: "phong", colorHint: 0x0000ff },
        { kind: "standard", colorHint: 0xffff00 },
        { kind: "physical", colorHint: 0xff00ff },
      ];

      for (const request of requests) {
        const material = manager.create(request);
        expect(material).toBeInstanceOf(THREE.Material);
      }
    });
  });

  // ================================
  // 3. Global Policy Switching
  // ================================
  describe("Global Policy Switching", () => {
    it("should switch global policy and use it for subsequent creates", () => {
      const mockCreate = jest.fn(() => new THREE.MeshBasicMaterial({ color: 0x0000ff }));
      const newPolicy: MaterialPolicy = {
        name: "new-global",
        create: mockCreate,
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerPolicy("new-global", newPolicy);
      manager.setGlobalPolicy("new-global");

      const request: MaterialRequest = { kind: "basic" };
      manager.create(request);

      expect(mockCreate).toHaveBeenCalled();
    });

    it("should return current global policy name", () => {
      const initialPolicy = manager.getGlobalPolicyName();
      expect(initialPolicy).toBe("default");

      const newPolicy: MaterialPolicy = {
        name: "test-global",
        create: jest.fn(() => new THREE.MeshLambertMaterial()),
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerPolicy("test-global", newPolicy);
      manager.setGlobalPolicy("test-global");

      expect(manager.getGlobalPolicyName()).toBe("test-global");
    });

    it("should throw when setting non-existent policy as global", () => {
      expect(() => {
        manager.setGlobalPolicy("non-existent");
      }).toThrow(/policy.*not found/i);
    });
  });

  // ================================
  // 4. Scoped Policies (Plugin-specific)
  // ================================
  describe("Scoped Policies (Plugin-specific)", () => {
    it("should create scoped policy for plugin namespace", () => {
      const scopedCreate = jest.fn(() => new THREE.MeshPhongMaterial());
      const scopedPolicy: MaterialPolicy = {
        name: "solar-system-scoped",
        create: scopedCreate,
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerScopedPolicy("solar-system", scopedPolicy);

      const request: MaterialRequest = { kind: "phong" };
      const context: PolicyContext = { entityId: "solar-system:earth" };

      manager.create(request, context);

      expect(scopedCreate).toHaveBeenCalled();
    });

    it("should fallback to global policy when entity not in scope", () => {
      const scopedCreate = jest.fn(() => new THREE.MeshPhongMaterial());
      const scopedPolicy: MaterialPolicy = {
        name: "solar-scoped",
        create: scopedCreate,
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerScopedPolicy("solar-system", scopedPolicy);

      const request: MaterialRequest = { kind: "lambert" };
      const context: PolicyContext = { entityId: "rigid-body:cube-1" };

      const material = manager.create(request, context);

      expect(scopedCreate).not.toHaveBeenCalled();
      expect(material).toBeInstanceOf(THREE.Material);
    });

    it("should override scoped policy with explicit policy name", () => {
      const scopedCreate = jest.fn(() => new THREE.MeshPhongMaterial());
      const explicitCreate = jest.fn(() => new THREE.MeshBasicMaterial());

      const scopedPolicy: MaterialPolicy = {
        name: "scoped",
        create: scopedCreate,
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      const explicitPolicy: MaterialPolicy = {
        name: "explicit",
        create: explicitCreate,
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerScopedPolicy("plugin-a", scopedPolicy);
      manager.registerPolicy("explicit", explicitPolicy);

      const request: MaterialRequest = { kind: "basic" };
      const context: PolicyContext = {
        entityId: "plugin-a:entity-1",
        policyName: "explicit",
      };

      manager.create(request, context);

      expect(explicitCreate).toHaveBeenCalled();
      expect(scopedCreate).not.toHaveBeenCalled();
    });
  });

  // ================================
  // 5. Policy Fallbacks & Error Handling
  // ================================
  describe("Policy Fallbacks & Error Handling", () => {
    it("should handle policy create throwing error", () => {
      const errorPolicy: MaterialPolicy = {
        name: "error-policy",
        create: () => {
          throw new Error("Policy creation failed");
        },
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerPolicy("error-policy", errorPolicy);

      const request: MaterialRequest = { kind: "lambert" };

      expect(() => {
        manager.create(request, { policyName: "error-policy" });
      }).toThrow(/Policy creation failed/i);
    });

    it("should provide default values for missing request properties", () => {
      const createSpy = jest.fn(() => new THREE.MeshLambertMaterial());
      const policy: MaterialPolicy = {
        name: "spy-policy",
        create: createSpy,
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerPolicy("spy-policy", policy);

      // Minimal request
      const request: MaterialRequest = { kind: "lambert" };
      manager.create(request, { policyName: "spy-policy" });

      expect(createSpy).toHaveBeenCalledWith(expect.objectContaining({ kind: "lambert" }), expect.any(Object));
    });
  });

  // ================================
  // 6. Material Cloning & Disposal
  // ================================
  describe("Material Cloning & Disposal", () => {
    it("should clone material using active policy", () => {
      const originalMaterial = new THREE.MeshLambertMaterial({ color: 0xff0000 });
      const cloneSpy = jest.fn(() => originalMaterial.clone());

      const policy: MaterialPolicy = {
        name: "clone-policy",
        create: jest.fn(),
        clone: cloneSpy,
        dispose: jest.fn(),
      };

      manager.registerPolicy("clone-policy", policy);
      manager.setGlobalPolicy("clone-policy");

      const clonedMaterial = manager.clone(originalMaterial);

      expect(cloneSpy).toHaveBeenCalledWith(originalMaterial);
      expect(clonedMaterial).toBeInstanceOf(THREE.MeshLambertMaterial);
      expect(clonedMaterial).not.toBe(originalMaterial);
    });

    it("should dispose material using active policy", () => {
      const material = new THREE.MeshLambertMaterial();
      const disposeSpy = jest.fn();

      const policy: MaterialPolicy = {
        name: "dispose-policy",
        create: jest.fn(),
        clone: jest.fn(),
        dispose: disposeSpy,
      };

      manager.registerPolicy("dispose-policy", policy);
      manager.setGlobalPolicy("dispose-policy");

      manager.disposeMaterial(material);

      expect(disposeSpy).toHaveBeenCalledWith(material);
    });

    it("should dispose all managed materials on manager dispose", () => {
      const material1 = manager.create({ kind: "lambert" });
      const material2 = manager.create({ kind: "basic" });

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
      const policy: MaterialPolicy = {
        name: "context-policy",
        create: createSpy,
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerPolicy("context-policy", policy);

      const request: MaterialRequest = { kind: "lambert", colorHint: 0x00ff00 };
      const context: PolicyContext = {
        entityId: "entity-123",
        tags: ["planet", "interactive"],
        meta: { mass: 5.972e24 },
      };

      manager.create(request, { ...context, policyName: "context-policy" });

      expect(createSpy).toHaveBeenCalledWith(
        request,
        expect.objectContaining({
          entityId: "entity-123",
          tags: ["planet", "interactive"],
          meta: { mass: 5.972e24 },
        })
      );
    });

    it("should handle missing context gracefully", () => {
      const request: MaterialRequest = { kind: "lambert" };

      // Should not throw, uses default context
      const material = manager.create(request);

      expect(material).toBeInstanceOf(THREE.Material);
    });

    it("should extract plugin namespace from entityId", () => {
      const createSpy = jest.fn(() => new THREE.MeshLambertMaterial());
      const policy: MaterialPolicy = {
        name: "namespace-policy",
        create: createSpy,
        clone: jest.fn(),
        dispose: jest.fn(),
      };

      manager.registerScopedPolicy("solar-system", policy);

      const request: MaterialRequest = { kind: "lambert" };
      const context: PolicyContext = { entityId: "solar-system:earth" };

      manager.create(request, context);

      expect(createSpy).toHaveBeenCalled();
    });
  });

  // ================================
  // 8. Edge Cases & Boundary Conditions
  // ================================
  describe("Edge Cases & Boundary Conditions", () => {
    it("should handle empty policy name gracefully", () => {
      const request: MaterialRequest = { kind: "lambert" };

      expect(() => {
        manager.create(request, { policyName: "" });
      }).toThrow();
    });

    it("should handle special characters in entity IDs", () => {
      const request: MaterialRequest = { kind: "lambert" };
      const context: PolicyContext = { entityId: "plugin:entity-with-special-chars_123-456" };

      const material = manager.create(request, context);

      expect(material).toBeInstanceOf(THREE.Material);
    });

    it("should handle very long entity IDs", () => {
      const longId = "a".repeat(1000);
      const request: MaterialRequest = { kind: "lambert" };
      const context: PolicyContext = { entityId: longId };

      const material = manager.create(request, context);

      expect(material).toBeInstanceOf(THREE.Material);
    });

    it("should prevent double disposal", () => {
      const material = manager.create({ kind: "lambert" });

      manager.disposeMaterial(material);

      // Second disposal should not throw
      expect(() => {
        manager.disposeMaterial(material);
      }).not.toThrow();
    });
  });
});
