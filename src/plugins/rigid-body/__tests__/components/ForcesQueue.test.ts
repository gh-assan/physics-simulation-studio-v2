import { ForcesQueue } from "@plugins/rigid-body/components/ForcesQueue";

describe("ForcesQueue Component (planned)", () => {
  it("starts empty", () => {
    const fq = new ForcesQueue();
    expect(fq.impulses.length).toBe(0);
  });

  it("can queue impulses and optional point", () => {
    const fq = new ForcesQueue();
    fq.addImpulse({ x: 1, y: 2, z: 3 });
    fq.addImpulse({ x: -1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    expect(fq.impulses.length).toBe(2);
    expect(fq.impulses[1].point).toEqual({ x: 0, y: 1, z: 0 });
  });

  it("clear() removes all impulses", () => {
    const fq = new ForcesQueue();
    fq.addImpulse({ x: 1, y: 2, z: 3 });
    fq.clear();
    expect(fq.impulses.length).toBe(0);
  });
});
