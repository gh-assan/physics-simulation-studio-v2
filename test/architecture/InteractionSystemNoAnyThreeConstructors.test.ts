import * as fs from "fs";
import * as path from "path";

/**
 * Architecture guard: InteractionSystem should not construct Three objects using `(three as any)` casts.
 * We want to progressively eliminate broad `as any` patterns around library constructors.
 */
describe("Architecture: InteractionSystem avoids (three as any) constructor casts", () => {
  it("contains no legacy any-cast Raycaster/Vector2 constructions", () => {
    const file = path.resolve(__dirname, "../../src/core/InteractionSystem.ts");
    const content = fs.readFileSync(file, "utf8");
    expect(/\(three as any\)\.Raycaster/.test(content)).toBe(false);
    expect(/\(three as any\)\.Vector2/.test(content)).toBe(false);
  });
});
