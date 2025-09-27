import { Shape } from "@plugins/rigid-body/components/Shape";

describe("Shape Component (planned)", () => {
  it("creates a cube with default size when only kind provided", () => {
    const shape = new Shape("cube");
    expect(shape.kind).toBe("cube");
    expect(shape.size).toEqual({ x: 1, y: 1, z: 1 });
  });

  it("creates a sphere with required radius", () => {
    const shape = new Shape("sphere", { radius: 2 });
    expect(shape.kind).toBe("sphere");
    expect(shape.radius).toBe(2);
  });

  it("throws if sphere missing radius", () => {
    expect(() => new Shape("sphere" as any)).toThrow(/radius/i);
  });

  it("creates a cylinder with radius & height", () => {
    const shape = new Shape("cylinder", { radius: 0.5, height: 3 });
    expect(shape.kind).toBe("cylinder");
    expect(shape.radius).toBe(0.5);
    expect(shape.height).toBe(3);
  });

  it("throws on unsupported kind", () => {
    // @ts-expect-error invalid kind
    expect(() => new Shape("pyramid")).toThrow(/unsupported/i);
  });
});
