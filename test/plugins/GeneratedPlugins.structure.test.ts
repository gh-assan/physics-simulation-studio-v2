// Remove extraneous @jest/globals import (Jest provides globals automatically)

// Intentionally import the (to-be) generated file. This will fail until the generator creates it.
import { GENERATED_PLUGINS } from "@plugins/__generated__/plugin-descriptors";

/**
 * Structural tests for the static plugin descriptor list.
 * These begin RED (failing) until the generation script and file exist.
 */

describe("Static Generated Plugins Descriptor List", () => {
  it("should export a non-empty array", () => {
    expect(Array.isArray(GENERATED_PLUGINS)).toBe(true);
    expect(GENERATED_PLUGINS.length).toBeGreaterThan(0);
  });

  it("should contain rigid-body plugin descriptor with required shape", () => {
    const rb = GENERATED_PLUGINS.find((p) => p.id === "rigid-body");
    expect(rb).toBeTruthy();
    expect(rb?.displayName).toMatch(/Rigid Body/i);
    expect(typeof rb?.exportName).toBe("string");
    expect(typeof rb?.factory).toBe("function");
  });

  it("should be sorted alphabetically by id", () => {
    const ids = GENERATED_PLUGINS.map((p) => p.id);
    const sorted = [...ids].sort();
    expect(ids).toEqual(sorted);
  });
});
