import { bootstrapCore } from "@studio/bootstrap";
import { Studio } from "@studio/Studio";

jest.useFakeTimers();

describe("bootstrapCore idempotency", () => {
  it("does not duplicate plugin registration or recreate entityCreation", async () => {
    const studio = new Studio();
    await studio.start();
    const firstEntityCreation = studio.entityCreation;
    const firstRegistry = studio.pluginRegistry;

    // Call bootstrapCore again explicitly
    await bootstrapCore(studio);
    expect(studio.pluginRegistry).toBe(firstRegistry);
    expect(studio.entityCreation).toBe(firstEntityCreation);
  });
});
