import { DebugFlags } from "@plugins/rigid-body/components/DebugFlags";

describe("DebugFlags Component (planned)", () => {
  it("defaults all flags to false", () => {
    const d = new DebugFlags();
    expect(d.showAabb).toBe(false);
    expect(d.showVelocity).toBe(false);
    expect(d.showCenter).toBe(false);
  });

  it("accepts initial overrides", () => {
    const d = new DebugFlags({ showAabb: true, showVelocity: true });
    expect(d.showAabb).toBe(true);
    expect(d.showVelocity).toBe(true);
    expect(d.showCenter).toBe(false);
  });
});
