import { rigidBodyParameterSchema } from "@plugins/rigid-body/parameterSchema";

describe("Rigid Body Parameter Schema", () => {
  it("should define parameters for mass, friction, and restitution", () => {
    expect(rigidBodyParameterSchema).toBeDefined();
    expect(rigidBodyParameterSchema.mass).toBeDefined();
    expect(rigidBodyParameterSchema.friction).toBeDefined();
    expect(rigidBodyParameterSchema.restitution).toBeDefined();

    expect(rigidBodyParameterSchema.mass.type).toBe("number");
    expect(rigidBodyParameterSchema.mass.default).toBe(1);
    expect(rigidBodyParameterSchema.mass.min).toBe(0.1);

    expect(rigidBodyParameterSchema.friction.type).toBe("number");
    expect(rigidBodyParameterSchema.friction.default).toBe(0.5);
    expect(rigidBodyParameterSchema.friction.min).toBe(0);
    expect(rigidBodyParameterSchema.friction.max).toBe(1);

    expect(rigidBodyParameterSchema.restitution.type).toBe("number");
    expect(rigidBodyParameterSchema.restitution.default).toBe(0.1);
    expect(rigidBodyParameterSchema.restitution.min).toBe(0);
    expect(rigidBodyParameterSchema.restitution.max).toBe(1);
  });

  it("should define extended parameters (shape, dimensions, damping, spawnCount, initialVelocity)", () => {
    // shape kind selector
    expect(rigidBodyParameterSchema.shape).toBeDefined();
    expect(rigidBodyParameterSchema.shape.type).toBe("select");
    expect(rigidBodyParameterSchema.shape.options).toEqual([
      "cube",
      "sphere",
      "cylinder",
    ]);
    expect(rigidBodyParameterSchema.shape.default).toBe("cube");

    // cube size triple
    expect(rigidBodyParameterSchema.size).toBeDefined();
    expect(rigidBodyParameterSchema.size.type).toBe("string");
    expect(JSON.parse(rigidBodyParameterSchema.size.default)).toEqual({
      x: 1,
      y: 1,
      z: 1,
    });
    // size stored as string; no numeric min in current schema implementation

    // sphere / cylinder radius
    expect(rigidBodyParameterSchema.radius).toBeDefined();
    expect(rigidBodyParameterSchema.radius.type).toBe("number");
    expect(rigidBodyParameterSchema.radius.min).toBe(0.01);

    // cylinder height
    expect(rigidBodyParameterSchema.height).toBeDefined();
    expect(rigidBodyParameterSchema.height.type).toBe("number");
    expect(rigidBodyParameterSchema.height.min).toBe(0.01);

    // damping
    expect(rigidBodyParameterSchema.linearDamping).toBeDefined();
    expect(rigidBodyParameterSchema.linearDamping.type).toBe("number");
    expect(rigidBodyParameterSchema.linearDamping.min).toBe(0);
    expect(rigidBodyParameterSchema.linearDamping.max).toBe(10);
    expect(rigidBodyParameterSchema.linearDamping.default).toBe(0);

    expect(rigidBodyParameterSchema.angularDamping).toBeDefined();
    expect(rigidBodyParameterSchema.angularDamping.type).toBe("number");
    expect(rigidBodyParameterSchema.angularDamping.min).toBe(0);
    expect(rigidBodyParameterSchema.angularDamping.max).toBe(10);
    expect(rigidBodyParameterSchema.angularDamping.default).toBe(0);

    // initial velocity
    expect(rigidBodyParameterSchema.initialVelocity).toBeDefined();
    expect(rigidBodyParameterSchema.initialVelocity.type).toBe("string");
    expect(
      JSON.parse(rigidBodyParameterSchema.initialVelocity.default),
    ).toEqual({ x: 0, y: 0, z: 0 });

    // spawn count
    expect(rigidBodyParameterSchema.spawnCount).toBeDefined();
    expect(rigidBodyParameterSchema.spawnCount.type).toBe("number");
    expect(rigidBodyParameterSchema.spawnCount.min).toBe(1);
    expect(rigidBodyParameterSchema.spawnCount.max).toBe(500);
    expect(rigidBodyParameterSchema.spawnCount.default).toBe(1);

    // conditional notes (metadata only) - presence check
    // conditions metadata not implemented in current schema version
  });
});
