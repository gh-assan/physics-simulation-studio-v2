import * as fs from "fs";
import * as path from "path";

/**
 * Architecture Test (initially failing until interface extracted):
 * Ensure a dedicated highlighting interface (IHighlighting) exists and GraphicsManager implements it.
 */

describe("Architecture: Highlighting Interface Contract", () => {
  const projectRoot = path.resolve(__dirname, "../..");
  const interfacesDir = path.join(projectRoot, "src", "interfaces");
  const graphicsFile = path.join(
    projectRoot,
    "src",
    "core",
    "GraphicsManager.ts",
  );

  it("defines IHighlighting with required methods", () => {
    const file = path.join(interfacesDir, "IHighlighting.ts");
    if (!fs.existsSync(file)) {
      throw new Error(
        "Missing IHighlighting.ts interface definition (expected to be created in phase 10).",
      );
    }
    const content = fs.readFileSync(file, "utf8");
    ["highlightSelection", "flashCollision"].forEach((method) => {
      if (!new RegExp(`\\b${method}\\s*\\(`).test(content)) {
        throw new Error(`IHighlighting missing method: ${method}`);
      }
    });
  });

  it("GraphicsManager implements IHighlighting (structural check)", () => {
    const content = fs.readFileSync(graphicsFile, "utf8");
    if (!/class\s+GraphicsManager/.test(content)) {
      throw new Error("GraphicsManager class not found");
    }
    ["highlightSelection", "flashCollision"].forEach((m) => {
      if (!new RegExp(`${m}\\s*\\(`).test(content)) {
        throw new Error(`GraphicsManager missing method: ${m}`);
      }
    });
  });
});
