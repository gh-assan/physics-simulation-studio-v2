import * as fs from "fs";
import * as path from "path";

describe("Architecture / Interface Contract Enforcement (Phase 1)", () => {
  const root = path.resolve(__dirname, "../../");

  function read(rel: string): string {
    return fs.readFileSync(path.join(root, rel), "utf8");
  }

  test("IPhysicsEngine should not expose unknown world type", () => {
    const content = read("src/interfaces/IPhysicsEngine.ts");
    const pattern = /getWorld\(\): unknown;/;
    expect(pattern.test(content)).toBe(false);
  });

  test("ISimulationPlugin should not return any for getParameterSchema", () => {
    const content = read("src/interfaces/ISimulationPlugin.ts");
    const pattern = /getParameterSchema\(\): any/;
    expect(pattern.test(content)).toBe(false);
  });

  test("Studio should not use (this.physics as any)", () => {
    const content = read("src/studio/Studio.ts");
    const pattern = /\(this\.physics as any\)/g;
    expect(content.match(pattern)).toBeNull();
  });

  test("No use of (graphics|graphicsManager as any).updateCollisionFlashes or .flashCollision", () => {
    const studio = read("src/studio/Studio.ts");
    const renderOrch = read("src/core/RenderOrchestrator.ts");
    const pattern = /as any\)\.(updateCollisionFlashes|flashCollision)/g;
    expect(studio.match(pattern) || renderOrch.match(pattern)).toBeNull();
  });
});
