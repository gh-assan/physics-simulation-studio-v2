import * as fs from "fs";
import * as path from "path";

/**
 * Architecture Guard: Core and Studio runtime code must not directly depend on Node-only modules (fs, path).
 * Node-specific access is allowed only under src/infrastructure/.
 */

describe("Architecture: No direct fs/path imports in core & studio runtime", () => {
  const projectRoot = path.resolve(__dirname, "../..");
  const _forbidden = ["fs", "path"];
  const targetDirs = [
    path.join(projectRoot, "src", "core"),
    path.join(projectRoot, "src", "studio"),
  ];

  function collectTsFiles(dir: string, acc: string[] = []): string[] {
    if (!fs.existsSync(dir)) return acc;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) collectTsFiles(full, acc);
      else if (/\.tsx?$/.test(e.name)) acc.push(full);
    }
    return acc;
  }

  it("contains no forbidden Node imports", () => {
    const violations: string[] = [];
    targetDirs.forEach((dir) => {
      collectTsFiles(dir).forEach((file) => {
        const content = fs.readFileSync(file, "utf8");
        if (/from\s+'fs'|from\s+"fs"|require\(['"]fs['"]\)/.test(content)) {
          violations.push(`${file}: imports fs`);
        }
        if (
          /from\s+'path'|from\s+"path"|require\(['"]path['"]\)/.test(content)
        ) {
          violations.push(`${file}: imports path`);
        }
      });
    });

    if (violations.length) {
      throw new Error(
        "Forbidden Node imports detected:\n" + violations.join("\n"),
      );
    }
  });
});
