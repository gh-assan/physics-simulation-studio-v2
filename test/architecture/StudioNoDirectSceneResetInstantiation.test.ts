import * as fs from "fs";
import * as path from "path";

describe("Architecture: Studio must not directly instantiate SafeSceneResetService", () => {
  it('Studio.ts should not contain "new SafeSceneResetService"', () => {
    const studioPath = path.resolve(__dirname, "../../src/studio/Studio.ts");
    const content = fs.readFileSync(studioPath, "utf8");
    if (/new\s+SafeSceneResetService\s*\(/.test(content)) {
      throw new Error(
        "Studio directly instantiates SafeSceneResetService; use dependency injection instead.",
      );
    }
  });
});
