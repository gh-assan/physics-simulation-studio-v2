import fs from "fs";
import path from "path";

// Task 18 Guard: ensure legacy tower-building API symbol fully removed from codebase.
// IMPORTANT: Do NOT place the literal target token in this file so the guard doesn't self-fail.
describe("Architecture Guard: no legacy tower builder symbol", () => {
  it("has zero occurrences of the removed API name in src/ and test/", () => {
    const TARGET = ["build", "Tower"].join(""); // assemble dynamically to avoid self reference
    const roots = ["src", "test"];
    let occurrences = 0;
    for (const root of roots) {
      const stack = [path.join(process.cwd(), root)];
      while (stack.length) {
        const current = stack.pop()!;
        const stat = fs.statSync(current);
        if (stat.isDirectory()) {
          for (const entry of fs.readdirSync(current)) {
            if (entry === "coverage" || entry.startsWith(".")) continue;
            stack.push(path.join(current, entry));
          }
        } else if (stat.isFile() && current.endsWith(".ts")) {
          if (current.endsWith("NoBuildTowerReferences.guard.test.ts"))
            continue; // skip self just in case
          const content = fs.readFileSync(current, "utf8");
          if (content.includes(TARGET)) {
            occurrences++;
          }
        }
      }
    }
    expect(occurrences).toBe(0);
  });
});
