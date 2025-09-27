import * as fs from "fs";
import * as path from "path";

/**
 * Architecture Guard: Studio must not import directly from 'three'.
 * Rationale: Decouple orchestration layer from rendering library specifics.
 */

describe("Architecture: Studio should not import three directly", () => {
  const STUDIO_FILE = path.resolve(__dirname, "../../src/studio/Studio.ts");
  it("Studio.ts contains no direct three import", () => {
    const content = fs.readFileSync(STUDIO_FILE, "utf8");
    const importPattern = new RegExp("from\\s+['\"]three['\"]");
    const namespacePattern = /import\s+\*\s+as\s+THREE/;
    if (importPattern.test(content) || namespacePattern.test(content)) {
      throw new Error(
        "Studio.ts must not import from three; use GraphicsManager abstractions.",
      );
    }
  });
});
