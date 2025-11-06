import { Studio } from "@studio/Studio";

describe("Studio.getDeltaTime() removal", () => {
  it("confirms getDeltaTime() method has been removed as unused dead code", () => {
    const studio = new Studio();

    // This test documents the removal of Studio.getDeltaTime() which was never
    // called anywhere in production or test code (verified via grep search).
    // The method returned this.currentDeltaTime, but that field is only written
    // to internally and was not part of the public API contract.

    // Type assertion to verify method doesn't exist
    expect(typeof (studio as any).getDeltaTime).toBe("undefined");
  });

  it("confirms currentDeltaTime private field was removed as unused dead storage", () => {
    const studio = new Studio();

    // This test documents the removal of Studio.currentDeltaTime which was
    // written to but never read (except by the now-removed getDeltaTime method).

    // Type assertion to verify field doesn't exist
    expect((studio as any).currentDeltaTime).toBeUndefined();
  });
});
