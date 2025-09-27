import * as fs from "fs";
import * as path from "path";

describe("Architecture: Studio should not maintain internal dragState (move to InteractionSystem)", () => {
  it("Studio.ts contains no direct dragState property declaration", () => {
    const studioPath = path.resolve(__dirname, "../../src/studio/Studio.ts");
    const content = fs.readFileSync(studioPath, "utf8");
    const pattern =
      /dragState:\s*{\s*entityId:\s*string;\s*screenX:\s*number;\s*screenY:\s*number;\s*}\s*\|\s*null/;
    if (pattern.test(content)) {
      throw new Error(
        "dragState still declared in Studio.ts – extract drag lifecycle to InteractionSystem.",
      );
    }
  });
});
