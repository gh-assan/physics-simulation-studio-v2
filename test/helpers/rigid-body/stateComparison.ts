/**
 * State Comparison Utilities
 *
 * Generic state snapshot and comparison functions for testing.
 * Provides flexible state capture and deep comparison with tolerance.
 */
import { Entity } from "@core/Entity";

export interface StateSnapshot {
  [key: string]: any;
}

export interface ComparisonResult {
  equal: boolean;
  differences: string[];
}

/**
 * Capture state from an entity by component names
 */
export function captureState(entity: Entity, componentNames: string[]): StateSnapshot {
  const snapshot: StateSnapshot = {
    entityId: entity.id,
  };

  for (const compName of componentNames) {
    const component = entity.getComponent(compName as any);
    if (component) {
      snapshot[compName] = { ...component };
    }
  }

  return snapshot;
}

/**
 * Capture state from multiple entities
 */
export function captureStates(entities: Entity[], componentNames: string[]): StateSnapshot[] {
  return entities.map((entity) => captureState(entity, componentNames));
}

/**
 * Compare two state snapshots with optional tolerance for numeric values
 */
export function compareStates(s1: StateSnapshot, s2: StateSnapshot, tolerance = 1e-10): ComparisonResult {
  const differences: string[] = [];

  // Compare all keys from both snapshots
  const allKeys = new Set([...Object.keys(s1), ...Object.keys(s2)]);

  for (const key of allKeys) {
    if (!(key in s1)) {
      differences.push(`Key "${key}" missing in first snapshot`);
      continue;
    }

    if (!(key in s2)) {
      differences.push(`Key "${key}" missing in second snapshot`);
      continue;
    }

    const diff = deepCompare(s1[key], s2[key], key, tolerance);
    if (diff) {
      differences.push(diff);
    }
  }

  return {
    equal: differences.length === 0,
    differences,
  };
}

/**
 * Deep comparison of two values with tolerance for numbers
 */
function deepCompare(v1: any, v2: any, path: string, tolerance: number): string | null {
  // Handle null/undefined
  if (v1 === null || v1 === undefined || v2 === null || v2 === undefined) {
    if (v1 !== v2) {
      return `${path}: ${v1} !== ${v2}`;
    }
    return null;
  }

  // Handle numbers
  if (typeof v1 === "number" && typeof v2 === "number") {
    if (Math.abs(v1 - v2) > tolerance) {
      return `${path}: ${v1} !== ${v2} (tolerance: ${tolerance})`;
    }
    return null;
  }

  // Handle objects
  if (typeof v1 === "object" && typeof v2 === "object") {
    const keys1 = Object.keys(v1);
    const keys2 = Object.keys(v2);

    // Check for missing keys
    for (const key of keys1) {
      if (!(key in v2)) {
        return `${path}.${key}: missing in second value`;
      }
    }

    for (const key of keys2) {
      if (!(key in v1)) {
        return `${path}.${key}: missing in first value`;
      }
    }

    // Recursively compare values
    for (const key of keys1) {
      const diff = deepCompare(v1[key], v2[key], `${path}.${key}`, tolerance);
      if (diff) {
        return diff;
      }
    }

    return null;
  }

  // Handle primitives
  if (v1 !== v2) {
    return `${path}: ${v1} !== ${v2}`;
  }

  return null;
}

/**
 * Assert two states are equal (throws if not)
 */
export function assertStatesEqual(s1: StateSnapshot, s2: StateSnapshot, tolerance = 1e-10, message?: string): void {
  const result = compareStates(s1, s2, tolerance);

  if (!result.equal) {
    const diffMessage = result.differences.join("\n  ");
    throw new Error(`${message || "States not equal"}:\n  ${diffMessage}`);
  }
}

/**
 * Check if a value is approximately equal to another (for numbers)
 */
export function approxEqual(a: number, b: number, tolerance = 1e-10): boolean {
  return Math.abs(a - b) <= tolerance;
}

/**
 * Check if two vectors are approximately equal
 */
export function vectorsEqual(v1: { x: number; y: number; z: number }, v2: { x: number; y: number; z: number }, tolerance = 1e-10): boolean {
  return approxEqual(v1.x, v2.x, tolerance) && approxEqual(v1.y, v2.y, tolerance) && approxEqual(v1.z, v2.z, tolerance);
}
