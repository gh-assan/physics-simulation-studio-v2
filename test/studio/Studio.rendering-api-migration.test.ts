import { Studio } from "@studio/Studio";

describe("Studio Rendering API Migration", () => {
  it("exposes rendering context directly and removes legacy graphics wrapper", () => {
    const studio = new Studio();

    // New API: studio.rendering should exist
    expect(studio.rendering).toBeDefined();
    expect(studio.rendering.scene).toBeDefined();
    expect(studio.rendering.camera).toBeDefined();
    expect(studio.rendering.renderer).toBeDefined();

    // Old API: studio.graphics should not exist
    expect((studio as any).graphics).toBeUndefined();
  });
});
