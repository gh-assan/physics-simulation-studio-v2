import * as fs from "fs";
import * as path from "path";

/**
 * Architecture Test: PropertyInspectorSystem should not dispose the entire pane every execute cycle.
 * This test intentionally fails while the anti-pattern (pane.dispose()) is still present.
 * After refactor, pane.dispose() should be removed from execute and replaced with incremental updates.
 */

const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const FILE_PATH = path.join(
  PROJECT_ROOT,
  "src",
  "core",
  "PropertyInspectorSystem.ts",
);

describe("Architecture: PropertyInspector incremental update", () => {
  test("should not dispose entire pane each frame", () => {
    const content = fs.readFileSync(FILE_PATH, "utf8");
    // Heuristic: direct call to pane.dispose() within execute body is an inefficiency violation
    const disposeRegex = /pane\.dispose\s*\(/;
    if (disposeRegex.test(content)) {
      throw new Error(
        "Inefficient inspector: pane.dispose() detected in execute(). Replace with incremental update strategy.",
      );
    }
  });
});
