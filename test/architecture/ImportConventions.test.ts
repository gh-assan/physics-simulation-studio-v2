import * as fs from "fs";
import * as path from "path";

/**
 * Architecture Test: Enforce import path conventions.
 * Disallow patterns like ../../src/... or ../../../src/... in test and plugin source files.
 * Require usage of tsconfig path aliases (@core, @interfaces, @studio, @plugins) or proper relative imports within src.
 */

const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const SRC_DIR = path.join(PROJECT_ROOT, "src");
const TEST_DIR = path.join(PROJECT_ROOT, "test");

function gatherTsFiles(root: string): string[] {
  const out: string[] = [];
  const stack = [root];
  while (stack.length) {
    const current = stack.pop()!;
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(current, e.name);
      if (e.isDirectory()) stack.push(full);
      else if (e.isFile() && full.endsWith(".ts")) out.push(full);
    }
  }
  return out;
}

describe("Architecture: Import Conventions", () => {
  test("No deep ../../../src style imports (use aliases)", () => {
    const files = [
      ...gatherTsFiles(TEST_DIR),
      ...gatherTsFiles(path.join(SRC_DIR, "plugins")),
    ].filter(
      (f) => !f.endsWith(path.join("__generated__", "plugin-descriptors.ts")),
    );
    const violations: string[] = [];
    const pattern = /from\s+['"](?:\.\.\/){1,}src\//; // ../../src/ or deeper
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      if (pattern.test(content)) {
        violations.push(file.replace(PROJECT_ROOT + path.sep, ""));
      }
    }
    if (violations.length) {
      throw new Error(
        "Import path convention violated (use path aliases):\n" +
          violations.join("\n"),
      );
    }
  });
});
