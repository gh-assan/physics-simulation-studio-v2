import * as fs from "fs";
import * as path from "path";

// Replaced legacy test: now we assert the loader file is intentionally absent after static index migration.

describe("Architecture: BrowserPluginManifestLoader removed", () => {
  it("is not present in the codebase (static plugin index migration)", () => {
    const projectRoot = path.resolve(__dirname, "../..");
    const file = path.join(
      projectRoot,
      "src",
      "infrastructure",
      "BrowserPluginManifestLoader.ts",
    );
    expect(fs.existsSync(file)).toBe(false);
  });
});
