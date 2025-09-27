import * as fs from "fs";
import * as path from "path";

/**
 * Architecture Test: Prevent leakage of `(as any)` casts in core/studio orchestration layer.
 * Allowed exceptions:
 *  - THREE dynamic constructors (Raycaster, Vector2) in Studio (external lib with incomplete types for dynamic access)
 */

describe("Architecture: No unnecessary (as any) casts in core/studio", () => {
  // Align root with repository root (three levels up already from test/architecture/*)
  const projectRoot = path.resolve(__dirname, "../..");
  const targets = ["src/studio/Studio.ts", "src/core/RenderOrchestrator.ts"];
  const allowedPatterns: RegExp[] = [
    /new \(THREE as any\)\.Raycaster/,
    /new \(THREE as any\)\.Vector2/,
  ];

  it("contains no disallowed (as any) casts", () => {
    const violations: { file: string; line: number; content: string }[] = [];

    targets.forEach((rel) => {
      const full = path.join(projectRoot, rel);
      const content = fs.readFileSync(full, "utf-8");
      content.split(/\n/).forEach((line, idx) => {
        if (line.includes("as any")) {
          // Skip allowed patterns
          const permitted = allowedPatterns.some((r) => r.test(line));
          if (!permitted) {
            violations.push({ file: rel, line: idx + 1, content: line.trim() });
          }
        }
      });
    });

    if (violations.length) {
      const message = violations
        .map((v) => `${v.file}:${v.line} => ${v.content}`)
        .join("\n");
      throw new Error(`Disallowed (as any) cast(s) found:\n${message}`);
    }
  });
});
