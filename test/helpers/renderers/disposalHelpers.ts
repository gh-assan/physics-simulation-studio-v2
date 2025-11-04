/**
 * @file disposalHelpers.ts
 * @description Test helpers for DisposalCoordinator tests
 */

import type { DisposableResource } from "@rendering/DisposalCoordinatorTypes";

// ================================
// Resource Creation Helpers
// ================================

export function createMockResource(): DisposableResource {
  return { dispose: jest.fn() };
}

export function createFailingResource(errorMessage = "Disposal failed"): DisposableResource {
  return {
    dispose: jest.fn(() => {
      throw new Error(errorMessage);
    }),
  };
}

export function createTrackedResource(tracker: string[], name: string): DisposableResource {
  return {
    dispose: jest.fn(() => tracker.push(name)),
  };
}

// ================================
// Assertion Helpers
// ================================

export function expectResourceDisposed(resource: DisposableResource, times = 1) {
  expect(resource.dispose).toHaveBeenCalledTimes(times);
}

export function expectResourceNotDisposed(resource: DisposableResource) {
  expect(resource.dispose).not.toHaveBeenCalled();
}

export function expectRegistered(coordinator: { isRegistered: (name: string) => boolean }, ...names: string[]) {
  for (const name of names) {
    expect(coordinator.isRegistered(name)).toBe(true);
  }
}

export function expectNotRegistered(coordinator: { isRegistered: (name: string) => boolean }, ...names: string[]) {
  for (const name of names) {
    expect(coordinator.isRegistered(name)).toBe(false);
  }
}

export function expectDisposalOrder(tracker: string[], expectedOrder: string[]) {
  expect(tracker).toEqual(expectedOrder);
}
