import * as fs from "fs";
import * as path from "path";

describe("Architecture: Studio should not maintain selectedEntityId (delegated to InteractionSystem)", () => {
  it("Studio.ts contains no direct selectedEntityId property declaration", () => {
    const studioPath = path.resolve(__dirname, "../../src/studio/Studio.ts");
    const content = fs.readFileSync(studioPath, "utf8");
    const pattern = /selectedEntityId:\s*string \| null/;
    if (pattern.test(content)) {
      throw new Error(
        "selectedEntityId still declared in Studio.ts – delegate to InteractionSystem entirely.",
      );
    }
  });
});
