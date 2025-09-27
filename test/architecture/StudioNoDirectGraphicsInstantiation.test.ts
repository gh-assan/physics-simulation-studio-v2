import * as fs from "fs";
import * as path from "path";

describe("Architecture: Studio must not directly instantiate GraphicsManager", () => {
  it('Studio.ts should not contain "new GraphicsManager"', () => {
    const studioPath = path.resolve(__dirname, "../../src/studio/Studio.ts");
    const content = fs.readFileSync(studioPath, "utf8");
    if (/new\s+GraphicsManager\s*\(/.test(content)) {
      throw new Error(
        "Studio directly instantiates GraphicsManager; use dependency injection instead.",
      );
    }
  });
});
