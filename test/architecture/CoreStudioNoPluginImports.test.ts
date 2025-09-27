import * as fs from "fs";
import * as path from "path";

/**
 * Architecture Test: Core & Studio must not depend on plugin implementation details.
 *
 * Disallow any import in src/core or src/studio that references the plugin layer.
 * Forbidden patterns:
 *   - Path alias: @plugins/...
 *   - Relative traversal that enters a plugins directory: ../../plugins/ or ../plugins/
 *   - Direct relative inside studio/core pointing to plugins (rare but guarded)
 *
 * Rationale:
 *   The plugin layer must be optional and dynamically bound. Core & Studio are foundational
 *   orchestration layers and should only depend on stable extension points (registries, interfaces).
 *   Coupling upward to concrete plugin code prevents modular loading and violates layering.
 *
 * Allowlist Exceptions (currently none). If an exception is truly required, add a targeted
 * regex with justification.
 */

describe("Architecture: Core & Studio must not import plugin code", () => {
  const projectRoot = path.resolve(__dirname, "../..");
  const coreDir = path.join(projectRoot, "src", "core");
  const studioDir = path.join(projectRoot, "src", "studio");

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

  const files = [...gatherTsFiles(coreDir), ...gatherTsFiles(studioDir)];

  // Allowlist: explicit plugin descriptor hydration is temporarily permitted until
  // a bootstrap layer owns static plugin registration. We ignore ONLY this exact path.
  const allowlistPatterns: RegExp[] = [
    /from\s+['"]@plugins\/__generated__\/plugin-descriptors['"]/,
  ];

  // Forbidden import matchers
  const patterns: { desc: string; regex: RegExp }[] = [
    { desc: "alias @plugins/...", regex: /from\s+['"]@plugins\// },
    {
      desc: "relative path entering plugins dir",
      regex: /from\s+['"][^'";]*\.\.\/[^'";]*plugins\//,
    },
    {
      desc: "relative path directly to plugins dir",
      regex: /from\s+['"][^'";]*plugins\//,
    },
  ];

  test("no plugin-layer imports in core or studio", () => {
    const violations: {
      file: string;
      line: number;
      content: string;
      pattern: string;
    }[] = [];
    files.forEach((f) => {
      const rel = f.replace(projectRoot + path.sep, "");
      const content = fs.readFileSync(f, "utf8");
      const lines = content.split(/\n/);
      lines.forEach((line, idx) => {
        if (!line.includes("from")) return; // quick skip
        // Skip allowlisted lines
        if (allowlistPatterns.some((r) => r.test(line))) return;
        for (const p of patterns) {
          if (p.regex.test(line)) {
            violations.push({
              file: rel,
              line: idx + 1,
              content: line.trim(),
              pattern: p.desc,
            });
            break;
          }
        }
      });
    });

    if (violations.length) {
      const report = violations
        .map((v) => `${v.file}:${v.line} [${v.pattern}] => ${v.content}`)
        .join("\n");
      throw new Error(
        "Core/Studio must not import plugin implementations. Found violations:\n" +
          report +
          "\n\nRemediation: Move shared contracts to interfaces layer, or introduce extension points in PluginRegistry.",
      );
    }
  });
});
