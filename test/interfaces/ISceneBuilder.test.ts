// RED test: importing interface that does not yet exist.
// Per Task 18 step 1: this should fail to compile until interface is added.

describe("ISceneBuilder interface contract (Task 18 Step 1)", () => {
  it("should be importable from src/interfaces/ISceneBuilder", async () => {
    // Dynamically import so TypeScript compile step enforces existence
    const mod = await import("../../src/interfaces/ISceneBuilder");
    expect(mod).toHaveProperty("SceneType");
    expect(mod).toHaveProperty("ISceneBuilder");
  });
});
