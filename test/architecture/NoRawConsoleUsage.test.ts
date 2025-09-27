import * as fs from "fs";
import * as path from "path";

/**
 * Ensures no raw console usage (log/info/warn/error/debug) appears in core or studio code
 * outside the dedicated Logger implementation. (Phase: Logging Standardization V1)
 */

describe("Architecture: No raw console usage outside Logger", () => {
  const ROOTS = [
    path.resolve(__dirname, "../../src/core"),
    path.resolve(__dirname, "../../src/studio"),
  ];
  const allowList = new Set([
    path.resolve(__dirname, "../../src/core/Logger.ts"),
  ]);
  const pattern = /console\.(log|info|warn|error|debug)\s*\(/;

  function walk(dir: string, files: string[] = []): string[] {
    for (const entry of fs.readdirSync(dir)) {
      const full = path.join(dir, entry);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) walk(full, files);
      else if (full.endsWith(".ts")) files.push(full);
    }
    return files;
  }

  it("contains no forbidden console calls", () => {
    ROOTS.forEach((root) => {
      const files = walk(root);
      files.forEach((f) => {
        if (allowList.has(f)) return;
        const content = fs.readFileSync(f, "utf8");
        if (pattern.test(content)) {
          throw new Error(
            `Raw console usage found in ${path.relative(process.cwd(), f)} – use ILogger abstraction.`,
          );
        }
      });
    });
  });
});
