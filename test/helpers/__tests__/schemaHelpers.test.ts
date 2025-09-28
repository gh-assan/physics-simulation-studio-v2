import {
  expectSchemaErrors,
  expectValidationError,
  generateSchemaTestCases,
} from "../schemaHelpers";

// These tests define desired behavior of schemaHelpers (fail-first until implementation exists).

describe("schemaHelpers", () => {
  describe("generateSchemaTestCases", () => {
    it("expands simple value arrays into individual cases", () => {
      const cases = generateSchemaTestCases<number>({
        field: "mass",
        values: [0, -1, -0.5],
        message: /mass must be > 0/,
        factory: (mass: number) => () => {
          // Simulate construction side-effect without returning value
          if (mass <= 0) throw new Error("mass must be > 0");
        },
      });
      expect(cases).toHaveLength(3);
      expect(cases.map((c) => c.name)).toEqual([
        "mass: 0",
        "mass: -1",
        "mass: -0.5",
      ]);
    });

    it("supports custom name formatter", () => {
      const cases = generateSchemaTestCases<number>({
        field: "restitution",
        values: [1.1, 2.0],
        name: (v: number) => `rest invalid -> ${v}`,
        message: /restitution must be in/,
        factory: (r: number) => () => {
          if (r > 1) throw new Error("restitution must be in [0,1]");
        },
      });
      expect(cases.map((c) => c.name)).toEqual([
        "rest invalid -> 1.1",
        "rest invalid -> 2",
      ]);
    });

    it("passes context object through to factory when provided", () => {
      const ctx = { baseMass: 1 };
      const cases = generateSchemaTestCases<number, { baseMass: number }>({
        field: "friction",
        values: [-0.1, -1],
        context: ctx,
        message: /friction must be in/,
        factory: (friction: number, _ctx) => () => {
          if (friction < 0) throw new Error("friction must be in [0,1]");
        },
      });
      expect(cases.every((c) => c.context === ctx)).toBe(true);
    });
  });

  describe("expectValidationError", () => {
    it("executes fn and asserts thrown message matches pattern", () => {
      expect(() =>
        expectValidationError(() => {
          throw new Error("mass must be > 0");
        }, /mass must be > 0/),
      ).not.toThrow();
    });

    it("throws informative error when function does not throw", () => {
      expect(() =>
        expectValidationError(() => {
          /* no throw */
        }, /boom/),
      ).toThrow(/Expected function to throw/);
    });

    it("throws informative error when message mismatch", () => {
      expect(() =>
        expectValidationError(() => {
          throw new Error("wrong message");
        }, /expected/),
      ).toThrow(/Expected error message to match/);
    });
  });

  describe("expectSchemaErrors", () => {
    it("combines case generation + validation execution to reduce boilerplate", () => {
      // This should not throw because all invalid values trigger expected errors
      expect(() =>
        expectSchemaErrors<number>({
          field: "mass",
          values: [0, -1, -0.5],
          message: /mass must be > 0/,
          factory: (mass: number) => () => {
            if (mass <= 0) throw new Error("mass must be > 0");
          },
        }),
      ).not.toThrow();
    });

    it("propagates validation failures from individual cases", () => {
      expect(() =>
        expectSchemaErrors<number>({
          field: "restitution",
          values: [1.1, 0.5], // 0.5 is valid and won't throw
          message: /restitution must be in/,
          factory: (r: number) => () => {
            if (r > 1) throw new Error("restitution must be in [0,1]");
            // 0.5 doesn't throw, which will make the test fail
          },
        }),
      ).toThrow(); // Should fail because 0.5 doesn't throw expected error
    });
  });
});
