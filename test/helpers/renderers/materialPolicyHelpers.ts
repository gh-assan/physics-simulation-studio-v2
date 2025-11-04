/**
 * @file materialPolicyHelpers.ts
 * @description Test helpers for MaterialPolicyManager tests
 */

import type { MaterialPolicy, MaterialRequest, PolicyContext } from "@rendering/MaterialPolicyTypes";
import * as THREE from "three";

// ================================
// Policy Creation Helpers
// ================================

export function createMockPolicy(
  name: string,
  options: {
    createFn?: jest.Mock;
    cloneFn?: jest.Mock;
    disposeFn?: jest.Mock;
  } = {}
): MaterialPolicy {
  return {
    name,
    create: options.createFn ?? jest.fn(() => new THREE.MeshLambertMaterial()),
    clone: options.cloneFn ?? jest.fn((m: THREE.Material) => m.clone()),
    dispose: options.disposeFn ?? jest.fn(),
  };
}

export function createTestRequest(overrides: Partial<MaterialRequest> = {}): MaterialRequest {
  return {
    kind: "lambert",
    ...overrides,
  };
}

export function createTestContext(overrides: Partial<PolicyContext> = {}): PolicyContext {
  return {
    entityId: "test-entity-123",
    ...overrides,
  };
}

// ================================
// Assertion Helpers
// ================================

export function expectPolicyToHaveBeenCalledWith(mockFn: jest.Mock, request: Partial<MaterialRequest>, context?: Partial<PolicyContext>) {
  if (context) {
    expect(mockFn).toHaveBeenCalledWith(expect.objectContaining(request), expect.objectContaining(context));
  } else {
    expect(mockFn).toHaveBeenCalledWith(expect.objectContaining(request), expect.any(Object));
  }
}

export function expectMaterialType(material: THREE.Material, type: new (...args: any[]) => THREE.Material) {
  expect(material).toBeInstanceOf(type);
  expect(material).not.toBeNull();
}
