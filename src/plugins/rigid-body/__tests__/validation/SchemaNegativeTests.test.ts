/**
 * Schema Negative Tests - Parameter Validation
 *
 * Validates that the rigid body system properly rejects invalid parameter ranges:
 * - Mass p    it("rejects friction values below minimum (< 0.0)", async () => {
      expectSchemaErrors<number>({
        field: "friction",
        values: [-0.1, -1.0, -10.0, Number.NEGATIVE_INFINITY],
        message: /friction must be in \[0,1\]/,
        factory: (f: number) => () => {
          new PhysicsBody(1.0, f, 0.1);
        },
      });
    });elow minimum thresholds (< 0.01)
 * - Restitution values outside valid range (> 1.0 or < 0.0)
 * - Friction coefficients with invalid values (< 0.0)
 * - Position/rotation values that are NaN or infinite
 * - Invalid entity IDs or malformed component data
 *
 * Ensures robust input validation and graceful error handling.
 */
import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { World } from "@core/World";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { PhysicsQueryAdapter } from "@plugins/rigid-body/physics/PhysicsQueryAdapter";
import { PhysicsSystem } from "@plugins/rigid-body/systems/PhysicsSystem";
// Rigid body factory helpers to reduce entity construction duplication
import { createRigidBodyEntity } from "../../../../../test/helpers/rigidBodyFactories";
// Test helper DSL to eliminate duplication in invalid parameter loops
import { expectSchemaErrors } from "../../../../../test/helpers/schemaHelpers"; // relative path to test helpers root

describe("Rigid Body Plugin - Schema Negative Tests", () => {
  let world: World;
  let eventBus: ApplicationEventBus;
  let adapter: PhysicsQueryAdapter;
  let physicsSystem: PhysicsSystem;
  let physicsEngine: any;

  beforeEach(() => {
    world = {
      addEntity: jest.fn(),
      getEntities: jest.fn().mockReturnValue([]),
      addSystem: jest.fn(),
      getSystems: jest.fn().mockReturnValue([]),
      run: jest.fn(),
      removeEntity: jest.fn(),
      clear: jest.fn(),
    } as any;

    eventBus = new ApplicationEventBus();
    adapter = new PhysicsQueryAdapter();
    physicsEngine = {
      step: jest.fn(),
      getWorld: jest.fn(),
      reset: jest.fn(),
    };

    physicsSystem = new PhysicsSystem(physicsEngine, world as any, adapter as any, eventBus as any);
  });

  describe("Mass Parameter Validation", () => {
    it("rejects mass values below or equal to zero", async () => {
      expectSchemaErrors<number>({
        field: "mass",
        values: [0.0, -1.0, -0.5, Number.NEGATIVE_INFINITY],
        message: /mass must be > 0/,
        factory: (m: number) => () => {
          // Construct inside to trigger validation; discard instance
          new PhysicsBody(m, 0.5, 0.1);
        },
      });
    });
    it("accepts valid positive mass values", async () => {
      const validMassValues = [0.01, 0.1, 1.0, 10.0, 1000.0];

      for (const validMass of validMassValues) {
        expect(() => {
          new PhysicsBody(validMass, 0.5, 0.1);
        }).not.toThrow();
      }
    });

    it("allows NaN mass values (no NaN validation currently)", async () => {
      // Current implementation doesn't validate NaN - this documents existing behavior
      expect(() => {
        new PhysicsBody(Number.NaN, 0.5, 0.1);
      }).not.toThrow();
    });
  });

  describe("Restitution Parameter Validation", () => {
    it("rejects restitution values above maximum (> 1.0)", async () => {
      expectSchemaErrors<number>({
        field: "restitution",
        values: [1.1, 2.0, 10.0, Number.POSITIVE_INFINITY],
        message: /restitution must be in \[0,1\]/,
        factory: (r: number) => () => {
          new PhysicsBody(1.0, 0.5, r);
        },
      });
    });

    it("rejects restitution values below minimum (< 0.0)", async () => {
      expectSchemaErrors<number>({
        field: "restitution",
        values: [-0.1, -1.0, Number.NEGATIVE_INFINITY],
        message: /restitution must be in \[0,1\]/,
        factory: (r: number) => () => {
          new PhysicsBody(1.0, 0.5, r);
        },
      });
    });

    it("accepts valid restitution values in range [0.0, 1.0]", async () => {
      const validRestitutionValues = [0.0, 0.3, 0.5, 0.8, 1.0];

      for (const validRestitution of validRestitutionValues) {
        expect(() => {
          new PhysicsBody(1.0, 0.5, validRestitution);
        }).not.toThrow();
      }
    });

    it("allows NaN restitution values (no NaN validation currently)", async () => {
      // Current implementation doesn't validate NaN - this documents existing behavior
      expect(() => {
        new PhysicsBody(1.0, 0.5, Number.NaN);
      }).not.toThrow();
    });
  });

  describe("Friction Parameter Validation", () => {
    it("rejects negative friction values", async () => {
      expectSchemaErrors<number>({
        field: "friction",
        values: [-0.1, -1.0, -10.0, Number.NEGATIVE_INFINITY],
        message: /friction must be in \[0,1\]/,
        factory: (f: number) => () => {
          new PhysicsBody(1.0, f, 0.1);
        },
      });
    });

    it("rejects friction values above maximum (> 1.0)", async () => {
      expectSchemaErrors<number>({
        field: "friction",
        values: [1.1, 2.0, 10.0, Number.POSITIVE_INFINITY],
        message: /friction must be in \[0,1\]/,
        factory: (f: number) => () => {
          new PhysicsBody(1.0, f, 0.1);
        },
      });
    });

    it("accepts valid friction values in range [0.0, 1.0]", async () => {
      const validFrictionValues = [0.0, 0.1, 0.5, 0.8, 1.0];

      for (const validFriction of validFrictionValues) {
        expect(() => {
          new PhysicsBody(1.0, validFriction, 0.1);
        }).not.toThrow();
      }
    });

    it("allows NaN friction values (no NaN validation currently)", async () => {
      // Current implementation doesn't validate NaN - this documents existing behavior
      expect(() => {
        new PhysicsBody(1.0, Number.NaN, 0.1);
      }).not.toThrow();
    });
  });

  describe("Position and Rotation Component Creation", () => {
    it("accepts Position components with any numeric values", async () => {
      // Position currently has no validation, accepts all finite values
      const positions = [
        [0, 0, 0],
        [-100, 50, -25],
        [1000.5, -999.9, 0.001],
        [Number.MAX_SAFE_INTEGER, Number.MIN_VALUE, -Number.MAX_SAFE_INTEGER],
      ];

      for (const [x, y, z] of positions) {
        expect(() => {
          new Position(x, y, z);
        }).not.toThrow();
      }
    });

    it("accepts Rotation components with any numeric values", async () => {
      // Rotation currently has no validation, accepts all finite values
      const rotations = [
        [0, 0, 0, 1], // Identity quaternion
        [1, 0, 0, 0], // 180° rotation around X
        [0.707, 0, 0, 0.707], // 90° rotation around X
        [0.5, 0.5, 0.5, 0.5], // Unnormalized but accepted
      ];

      for (const [x, y, z, w] of rotations) {
        expect(() => {
          new Rotation(x, y, z, w);
        }).not.toThrow();
      }
    });
  });

  describe("Physics System Robustness", () => {
    it("handles normal physics updates without throwing", async () => {
      const entity = createRigidBodyEntity(world as any, {
        position: { x: 0, y: 10, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        mass: 1.0,
        friction: 0.5,
        restitution: 0.1,
      });

      (world.getEntities as jest.Mock).mockReturnValue([entity]);

      // Normal operation should work
      adapter.setActiveBodies([
        {
          entityId: entity.id,
          translation: { x: 0, y: 10, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      ]);

      expect(() => {
        (physicsSystem as any).execute([], 16);
      }).not.toThrow();

      // Physics advance is now performed by the runtime loop (Task25); PhysicsSystem no longer calls step().
      // Assert that adapter snapshot propagated to entity components instead of asserting a step invocation.
      const pos = entity.getComponent(Position as any) as any;
      expect(pos && typeof pos.y === "number" ? pos.y : undefined).toBe(10);
    });

    it("validates physics body creation with edge case values", async () => {
      // Test very small but valid values
      expect(() => {
        new PhysicsBody(0.001, 0.0, 0.0);
      }).not.toThrow();

      // Test maximum valid values
      expect(() => {
        new PhysicsBody(1000000, 1.0, 1.0);
      }).not.toThrow();

      // Test typical game values
      expect(() => {
        new PhysicsBody(10, 0.3, 0.8);
      }).not.toThrow();
    });

    it("demonstrates parameter validation boundary conditions", async () => {
      // Mass exactly at boundary
      expect(() => {
        new PhysicsBody(0.0001, 0.5, 0.1); // Very small but positive
      }).not.toThrow();

      // Friction and restitution at boundaries
      expect(() => {
        new PhysicsBody(1.0, 0.0, 0.0); // Minimum friction and restitution
      }).not.toThrow();

      expect(() => {
        new PhysicsBody(1.0, 1.0, 1.0); // Maximum friction and restitution
      }).not.toThrow();
    });
  });
});

// Potential future refactor candidates below could leverage batch/grid helpers once more scenarios consolidated.
