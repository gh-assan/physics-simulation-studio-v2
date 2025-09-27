import { GraphicsManager } from "@core/GraphicsManager";

describe("GraphicsManager.ensureInfrastructure", () => {
  it("is idempotent (second call adds nothing new)", () => {
    const gm = new GraphicsManager();
    const first = gm.ensureInfrastructure();
    const second = gm.ensureInfrastructure();
    // Second call should never add new infra objects
    expect(second.added).toBe(0);
    // Total infra objects should be at least the same after second call
    expect(second.total).toBeGreaterThanOrEqual(first.total);
    // Sanity: total should be between 0 and 3 (in test env three may be partially mocked)
    expect(second.total).toBeGreaterThanOrEqual(0);
    expect(second.total).toBeLessThanOrEqual(3);
  });
});
