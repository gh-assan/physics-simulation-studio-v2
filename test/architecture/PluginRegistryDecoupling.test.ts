import * as fs from "fs";
import * as path from "path";

/**
 * Phase 3 Architecture Guard (EXPECTED TO FAIL INITIALLY):
 * Ensures PluginRegistry does not directly depend on Node-only modules (fs/path) and
 * does not contain silent empty catch blocks for plugin loading logic.
 */

describe("Architecture / PluginRegistry decoupling (Phase 3)", () => {
  const registryPath = path.resolve(
    __dirname,
    "../../src/core/PluginRegistry.ts",
  );
  const content = fs.readFileSync(registryPath, "utf8");

  test("should not import fs or path directly", () => {
    const forbidden = /from\s+'fs'|from\s+"fs"|from\s+'path'|from\s+"path"/;
    expect(forbidden.test(content)).toBe(false);
  });

  test("should not have empty catch blocks swallowing errors", () => {
    // Pattern: catch (err) { } or catch { } with only comments/whitespace
    const emptyCatch =
      /catch\s*(?:\([^)]*\))?\s*{\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/|\s)*}/g;
    const matches = content.match(emptyCatch) || [];
    expect(matches.length).toBe(0);
  });
});
