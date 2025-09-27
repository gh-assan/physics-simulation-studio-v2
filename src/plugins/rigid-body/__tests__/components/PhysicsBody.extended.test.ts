import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";

describe("PhysicsBody Extended (planned)", () => {
  it("supports damping fields with defaults", () => {
    const body = new PhysicsBody();
    expect(body.linearDamping).toBe(0);
    expect(body.angularDamping).toBe(0);
  });

  it("throws for invalid mass", () => {
    expect(() => new PhysicsBody(-1, 0.5, 0.1)).toThrow(/mass/i);
  });
});
