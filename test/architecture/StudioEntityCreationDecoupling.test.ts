import * as fs from "fs";
import * as path from "path";

/**
 * Architecture Guard: Studio may not instantiate ECS Entities directly.
 * Motivation (V7): Enforce creation via IEntityCreationService (plugin-owned) to avoid
 * leaking component knowledge / construction details into orchestration layer.
 */

describe("Architecture: Studio entity creation decoupling", () => {
  const STUDIO_FILE = path.resolve(__dirname, "../../src/studio/Studio.ts");
  it("does not call new Entity()", () => {
    const content = fs.readFileSync(STUDIO_FILE, "utf8");
    if (/new\s+Entity\s*\(/.test(content)) {
      throw new Error(
        "Studio.ts must not directly instantiate Entity; use IEntityCreationService abstraction.",
      );
    }
  });
});
