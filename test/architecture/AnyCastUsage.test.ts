import fs from "fs";
import path from "path";

describe("Architecture: any-cast usage guard", () => {
  // Core files we want to scan
  const targetDir = path.resolve(__dirname, "../../src/core");
  const includedFiles = [
    "ApplicationEventBus.ts",
    "GraphicsManager.ts",
    "RenderOrchestrator.ts",
    "VisibilityOrchestrator.ts",
    "InteractionSystem.ts",
    "PropertyInspectorSystem.ts",
    "World.ts",
    "UIManager.ts",
  ];

  // Allowlist rationale:
  // Some external library interop (Three.js dynamic property or material restoration) may still require a narrow any-cast.
  // We enumerate exact file:line substrings we currently accept while refactoring toward removal.
  const allowedSubstrings: string[] = [
    // Intentionally left empty after refactor; add temporary entries here only with rationale & removal ticket.
  ];

  function collectAnyCasts(filePath: string) {
    const content = fs.readFileSync(filePath, "utf-8");
    const lines = content.split(/\r?\n/);
    const occurrences: string[] = [];
    lines.forEach((line, idx) => {
      if (line.includes(" as any") || line.includes("(THREE as any)")) {
        occurrences.push(
          path.basename(filePath) +
            ":" +
            (idx + 1).toString().padStart(4, "0") +
            " " +
            line.trim(),
        );
      }
    });
    return occurrences;
  }

  it("contains no unexpected (as any) casts in guarded core files", () => {
    const unexpected: string[] = [];
    const allowed = new Set(allowedSubstrings);

    includedFiles.forEach((f) => {
      const full = path.join(targetDir, f);
      if (!fs.existsSync(full)) return; // tolerate missing optional orchestrators
      const found = collectAnyCasts(full);
      for (const occ of found) {
        // We match by startsWith file:line ignoring the rest of line for stability
        const _base = occ.split(" ").slice(0, 2).join(" ");
        let allowedMatch = false;
        for (const allow of allowed) {
          if (allow.includes(path.basename(full))) {
            // loosen match: same filename and line number is enough
            const linePart = allow.match(/:(\d+)/);
            if (linePart && occ.includes(":" + linePart[1] + " ")) {
              allowedMatch = true;
              break;
            }
          }
        }
        if (!allowedMatch) {
          unexpected.push(occ);
        }
      }
    });

    if (unexpected.length) {
      const report = unexpected.join("\n");
      throw new Error(
        "Found disallowed any-cast usage in core files:\n" +
          report +
          "\n\nIf a cast is temporarily necessary, add a narrowly-scoped allowlist entry with rationale, then refactor it away.",
      );
    }
  });
});
