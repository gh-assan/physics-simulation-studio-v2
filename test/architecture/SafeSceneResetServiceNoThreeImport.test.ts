import * as fs from "fs";
import * as path from "path";

describe("Architecture: SafeSceneResetService must not import three directly", () => {
  const FILE = path.resolve(
    __dirname,
    "../../src/core/SafeSceneResetService.ts",
  );
  it("contains no direct three import", () => {
    const content = fs.readFileSync(FILE, "utf8");
    if (
      /from\s+['"]three['"]/.test(content) ||
      /import\s+\*\s+as\s+THREE/.test(content)
    ) {
      throw new Error(
        "SafeSceneResetService.ts must not import three; delegate infra recreation to GraphicsManager.",
      );
    }
  });
});
