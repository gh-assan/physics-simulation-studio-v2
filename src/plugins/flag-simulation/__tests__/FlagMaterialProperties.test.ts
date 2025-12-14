import { describe, expect, it } from "@jest/globals";
import { setupFlagPlugin } from "./flagTestHarness";

describe("FlagClothRenderer - Material Properties", () => {
  it("should create cloth renderer with material and pole", async () => {
    const { renderer } = await setupFlagPlugin();

    // Verify renderer exists
    expect(renderer).toBeDefined();
    // Verify material exists
    expect(renderer.material).toBeDefined();
    // Verify geometry exists and has position attribute
    expect(renderer.geometry).toBeDefined();
    expect(renderer.geometry.attributes.position).toBeDefined();
  });

  it("should create pole for flag support", async () => {
    const { renderer } = await setupFlagPlugin();

    // Verify pole exists
    const pole = (renderer as any).pole;
    expect(pole).toBeDefined();
    // Verify pole has material
    expect(pole.material).toBeDefined();
    // Verify pole is visible
    expect(pole.visible).toBe(true);
  });
});
