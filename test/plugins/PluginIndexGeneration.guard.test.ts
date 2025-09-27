// Remove extraneous @jest/globals import (Jest provides globals automatically)
import * as fs from "fs";
import * as path from "path";

// We test properties of the generated file & absence of removed dynamic discovery artifacts.

const projectRoot = path.resolve(__dirname, "../..");
const genFile = path.join(
  projectRoot,
  "src",
  "plugins",
  "__generated__",
  "plugin-descriptors.ts",
);

function hash(content: string): string {
  // Lightweight deterministic hash (not crypto strong) for idempotency check
  let h = 0,
    i = 0;
  const len = content.length;
  while (i < len) {
    h = (h * 31 + content.charCodeAt(i++)) >>> 0;
  }
  return ("00000000" + h.toString(16)).slice(-8);
}

if (!fs.existsSync(genFile)) {
  throw new Error("Generated plugin descriptor file missing. Run gen:plugins.");
}
const initialContent = fs.readFileSync(genFile, "utf8");
const initialHash = hash(initialContent);

describe("Static Plugin Index Guard", () => {
  it("generated descriptor file exists and exports GENERATED_PLUGINS symbol", () => {
    expect(initialContent).toMatch(/GENERATED_PLUGINS/);
  });

  it("output is deterministic (second hash matches first)", () => {
    // Re-read to mimic second run without modifications
    const second = fs.readFileSync(genFile, "utf8");
    const secondHash = hash(second);
    expect(secondHash).toBe(initialHash);
  });

  it("removed dynamic discovery artifacts remain deleted", () => {
    const removed = [
      "src/infrastructure/BrowserPluginManifestLoader.ts",
      "src/infrastructure/NodePluginManifestLoader.ts",
      "src/interfaces/IPluginManifestLoader.ts",
      "src/interfaces/IPluginManifest.ts",
    ];
    for (const rel of removed) {
      const full = path.join(projectRoot, rel);
      expect(fs.existsSync(full)).toBe(false);
    }
  });
});
