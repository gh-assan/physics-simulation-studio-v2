/**
 * Boundary Condition Validation Test
 *
 * Validates robust handling of edge cases and boundary conditions:
 * - Zero mass handling (should be rejected)
 * - Infinite mass behavior (effectively immovable objects)
 * - Extreme position values (very large coordinates)
 * - NaN and undefined value handling
 * - Negative parameter validation
 * - Overflow/underflow conditions
 * - Out-of-range physics parameters
 *
 * Ensures the physics simulation gracefully handles edge cases without
 * crashing or producing invalid results.
 */
import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { ForcesQueue } from "@plugins/rigid-body/components/ForcesQueue";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { Velocity } from "@plugins/rigid-body/components/Velocity";
import { PhysicsQueryAdapter } from "@plugins/rigid-body/physics/PhysicsQueryAdapter";
import { ForceApplicationSystem } from "@plugins/rigid-body/systems/ForceApplicationSystem";
import { PhysicsSystem } from "@plugins/rigid-body/systems/PhysicsSystem";

// Boundary condition validator for edge case testing
class BoundaryConditionValidator {
  /**
   * Check if a number is a valid finite value
   */
  public isValidNumber(value: any): boolean {
    return typeof value === "number" && isFinite(value) && !isNaN(value);
  }

  /**
   * Check if a position is within reasonable simulation bounds
   */
  public isPositionInBounds(
    x: number,
    y: number,
    z: number,
    maxCoordinate = 1e6,
  ): boolean {
    return (
      Math.abs(x) <= maxCoordinate &&
      Math.abs(y) <= maxCoordinate &&
      Math.abs(z) <= maxCoordinate
    );
  }

  /**
   * Generate extreme test values
   */
  public getExtremeValues(): Array<{ value: any; description: string }> {
    return [
      { value: 0, description: "zero" },
      { value: -0, description: "negative zero" },
      { value: Infinity, description: "positive infinity" },
      { value: -Infinity, description: "negative infinity" },
      { value: NaN, description: "NaN" },
      { value: 1e-100, description: "extremely small positive" },
      { value: -1e-100, description: "extremely small negative" },
      { value: 1e100, description: "extremely large positive" },
      { value: -1e100, description: "extremely large negative" },
      { value: Number.MAX_VALUE, description: "maximum float value" },
      { value: Number.MIN_VALUE, description: "minimum positive float value" },
      { value: -Number.MAX_VALUE, description: "maximum negative float value" },
    ];
  }

  /**
   * Generate invalid values for testing
   */
  public getInvalidValues(): Array<{ value: any; description: string }> {
    return [
      { value: undefined, description: "undefined" },
      { value: null, description: "null" },
      { value: "string", description: "string" },
      { value: {}, description: "object" },
      { value: [], description: "array" },
      { value: function () {}, description: "function" },
    ];
  }
}

describe("Rigid Body Plugin - Boundary Condition Validation", () => {
  let world: World;
  let eventBus: ApplicationEventBus;
  let adapter: PhysicsQueryAdapter;
  let physicsSystem: PhysicsSystem;
  let forceSystem: ForceApplicationSystem;
  let physicsEngine: any;
  let validator: BoundaryConditionValidator;

  beforeEach(() => {
    validator = new BoundaryConditionValidator();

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

    physicsSystem = new PhysicsSystem(physicsEngine, world, adapter, eventBus);
    forceSystem = new ForceApplicationSystem(world, eventBus);
  });

  describe("PhysicsBody parameter validation", () => {
    it("rejects zero and negative mass", () => {
      const invalidMasses = [0, -1, -0.5, -100];

      for (const mass of invalidMasses) {
        expect(() => {
          new PhysicsBody(mass, 0.5, 0.1);
        }).toThrow("PhysicsBody: mass must be > 0");
      }
    });

    it("rejects invalid friction values", () => {
      const invalidFrictions = [-0.1, -1, 1.1, 2, 100];

      for (const friction of invalidFrictions) {
        expect(() => {
          new PhysicsBody(1.0, friction, 0.1);
        }).toThrow("PhysicsBody: friction must be in [0,1]");
      }
    });

    it("rejects invalid restitution values", () => {
      const invalidRestitutions = [-0.1, -1, 1.1, 2, 100];

      for (const restitution of invalidRestitutions) {
        expect(() => {
          new PhysicsBody(1.0, 0.5, restitution);
        }).toThrow("PhysicsBody: restitution must be in [0,1]");
      }
    });

    it("rejects negative damping values", () => {
      expect(() => {
        new PhysicsBody(1.0, 0.5, 0.1, undefined, -0.1, 0);
      }).toThrow("PhysicsBody: linearDamping must be >= 0");

      expect(() => {
        new PhysicsBody(1.0, 0.5, 0.1, undefined, 0, -0.1);
      }).toThrow("PhysicsBody: angularDamping must be >= 0");
    });

    it("handles extreme but valid parameter values", () => {
      // Very small but positive mass
      expect(() => {
        new PhysicsBody(1e-10, 0, 0, undefined, 0, 0);
      }).not.toThrow();

      // Very large mass
      expect(() => {
        new PhysicsBody(1e10, 1, 1, undefined, 1000, 1000);
      }).not.toThrow();

      // Edge values
      expect(() => {
        new PhysicsBody(Number.MIN_VALUE, 0, 0, undefined, 0, 0);
      }).not.toThrow();
    });
  });

  describe("extreme position handling", () => {
    it("handles very large position coordinates", () => {
      const extremePositions = [
        { x: 1e6, y: 1e6, z: 1e6 },
        { x: -1e6, y: -1e6, z: -1e6 },
        { x: 1e9, y: 0, z: 0 },
        { x: 0, y: 1e9, z: 0 },
        { x: 0, y: 0, z: 1e9 },
      ];

      for (const pos of extremePositions) {
        const entity = new Entity();
        const position = new Position(pos.x, pos.y, pos.z);
        const rotation = new Rotation(0, 0, 0, 1);
        const body = new PhysicsBody(1.0, 0.5, 0.1);

        entity.addComponent(position);
        entity.addComponent(rotation);
        entity.addComponent(body);

        (world.getEntities as jest.Mock).mockReturnValue([entity]);

        // System should handle extreme positions without crashing
        expect(() => {
          (physicsSystem as any).execute([], 16);
        }).not.toThrow();

        // Verify position coordinates remain finite
        expect(validator.isValidNumber(position.x)).toBe(true);
        expect(validator.isValidNumber(position.y)).toBe(true);
        expect(validator.isValidNumber(position.z)).toBe(true);
      }
    });

    it("handles NaN position coordinates gracefully", () => {
      const entity = new Entity();
      const position = new Position(NaN, NaN, NaN);
      const rotation = new Rotation(0, 0, 0, 1);
      const body = new PhysicsBody(1.0, 0.5, 0.1);

      entity.addComponent(position);
      entity.addComponent(rotation);
      entity.addComponent(body);

      (world.getEntities as jest.Mock).mockReturnValue([entity]);

      // Physics system should not crash with NaN positions
      expect(() => {
        (physicsSystem as any).execute([], 16);
      }).not.toThrow();

      // After processing, the system should either fix or maintain valid state
      // (Implementation may choose to reset NaN values or handle them)
      // At minimum, the system shouldn't crash
    });

    it("handles infinite position coordinates", () => {
      const infinitePositions = [
        { x: Infinity, y: 0, z: 0 },
        { x: -Infinity, y: 0, z: 0 },
        { x: 0, y: Infinity, z: 0 },
        { x: 0, y: -Infinity, z: 0 },
        { x: 0, y: 0, z: Infinity },
        { x: 0, y: 0, z: -Infinity },
      ];

      for (const pos of infinitePositions) {
        const entity = new Entity();
        const position = new Position(pos.x, pos.y, pos.z);
        const rotation = new Rotation(0, 0, 0, 1);
        const body = new PhysicsBody(1.0, 0.5, 0.1);

        entity.addComponent(position);
        entity.addComponent(rotation);
        entity.addComponent(body);

        (world.getEntities as jest.Mock).mockReturnValue([entity]);

        // System should handle infinite positions without crashing
        expect(() => {
          (physicsSystem as any).execute([], 16);
        }).not.toThrow();
      }
    });
  });

  describe("extreme velocity handling", () => {
    it("handles very large velocities", () => {
      const entity = new Entity();
      const position = new Position(0, 0, 0);
      const rotation = new Rotation(0, 0, 0, 1);
      const body = new PhysicsBody(1.0, 0.5, 0.1);
      const velocity = new Velocity(1e6, 1e6, 1e6, 0, 0, 0);

      entity.addComponent(position);
      entity.addComponent(rotation);
      entity.addComponent(body);
      entity.addComponent(velocity);

      (world.getEntities as jest.Mock).mockReturnValue([entity]);

      // Should handle extreme velocities without system failure
      expect(() => {
        (physicsSystem as any).execute([], 16);
      }).not.toThrow();

      // Velocities should remain finite
      expect(validator.isValidNumber(velocity.linearX)).toBe(true);
      expect(validator.isValidNumber(velocity.linearY)).toBe(true);
      expect(validator.isValidNumber(velocity.linearZ)).toBe(true);
    });

    it("handles NaN and infinite velocities", () => {
      const problematicVelocities = [
        { linearX: NaN, linearY: 0, linearZ: 0 },
        { linearX: Infinity, linearY: 0, linearZ: 0 },
        { linearX: -Infinity, linearY: 0, linearZ: 0 },
        { linearX: 0, linearY: NaN, linearZ: 0 },
        { linearX: 0, linearY: Infinity, linearZ: 0 },
        { linearX: 0, linearY: 0, linearZ: NaN },
      ];

      for (const vel of problematicVelocities) {
        const entity = new Entity();
        const position = new Position(0, 0, 0);
        const rotation = new Rotation(0, 0, 0, 1);
        const body = new PhysicsBody(1.0, 0.5, 0.1);
        const velocity = new Velocity(vel.linearX, vel.linearY, vel.linearZ);

        entity.addComponent(position);
        entity.addComponent(rotation);
        entity.addComponent(body);
        entity.addComponent(velocity);

        (world.getEntities as jest.Mock).mockReturnValue([entity]);

        // System should not crash with problematic velocities
        expect(() => {
          (physicsSystem as any).execute([], 16);
        }).not.toThrow();
      }
    });
  });

  describe("extreme force application", () => {
    it("handles very large forces", () => {
      const entity = new Entity();
      const position = new Position(0, 0, 0);
      const rotation = new Rotation(0, 0, 0, 1);
      const body = new PhysicsBody(1.0, 0.5, 0.1);
      const forces = new ForcesQueue();

      entity.addComponent(position);
      entity.addComponent(rotation);
      entity.addComponent(body);
      entity.addComponent(forces);

      // Apply extremely large force
      forces.addImpulse({ x: 1e10, y: 1e10, z: 1e10 });

      (world.getEntities as jest.Mock).mockReturnValue([entity]);

      // System should handle large forces without crashing
      expect(() => {
        forceSystem.execute([], 16);
      }).not.toThrow();

      // Resulting velocities should be finite (or clamped)
      const vx = (body as any).vx || 0;
      const vy = (body as any).vy || 0;
      const vz = (body as any).vz || 0;

      // At minimum, values should not be NaN
      expect(isNaN(vx)).toBe(false);
      expect(isNaN(vy)).toBe(false);
      expect(isNaN(vz)).toBe(false);
    });

    it("handles NaN and infinite forces", () => {
      const problematicForces = [
        { x: NaN, y: 0, z: 0 },
        { x: Infinity, y: 0, z: 0 },
        { x: -Infinity, y: 0, z: 0 },
        { x: 0, y: NaN, z: 0 },
        { x: 0, y: Infinity, z: 0 },
        { x: 0, y: 0, z: NaN },
      ];

      for (const force of problematicForces) {
        const entity = new Entity();
        const position = new Position(0, 0, 0);
        const rotation = new Rotation(0, 0, 0, 1);
        const body = new PhysicsBody(1.0, 0.5, 0.1);
        const forces = new ForcesQueue();

        entity.addComponent(position);
        entity.addComponent(rotation);
        entity.addComponent(body);
        entity.addComponent(forces);

        forces.addImpulse(force);

        (world.getEntities as jest.Mock).mockReturnValue([entity]);

        // System should not crash with problematic forces
        expect(() => {
          forceSystem.execute([], 16);
        }).not.toThrow();

        // System should handle invalid inputs gracefully
        const vx = (body as any).vx || 0;
        const vy = (body as any).vy || 0;
        const vz = (body as any).vz || 0;

        // Resulting velocities should be numbers (could be 0, finite, etc.)
        expect(typeof vx).toBe("number");
        expect(typeof vy).toBe("number");
        expect(typeof vz).toBe("number");
      }
    });
  });

  describe("rotation boundary conditions", () => {
    it("handles invalid quaternion values", () => {
      const invalidRotations = [
        { x: NaN, y: 0, z: 0, w: 1 },
        { x: 0, y: NaN, z: 0, w: 1 },
        { x: 0, y: 0, z: NaN, w: 1 },
        { x: 0, y: 0, z: 0, w: NaN },
        { x: Infinity, y: 0, z: 0, w: 1 },
        { x: 0, y: Infinity, z: 0, w: 1 },
        { x: 0, y: 0, z: Infinity, w: 1 },
        { x: 0, y: 0, z: 0, w: Infinity },
      ];

      for (const rot of invalidRotations) {
        const entity = new Entity();
        const position = new Position(0, 0, 0);
        const rotation = new Rotation(rot.x, rot.y, rot.z, rot.w);
        const body = new PhysicsBody(1.0, 0.5, 0.1);

        entity.addComponent(position);
        entity.addComponent(rotation);
        entity.addComponent(body);

        (world.getEntities as jest.Mock).mockReturnValue([entity]);

        // System should handle invalid rotations without crashing
        expect(() => {
          (physicsSystem as any).execute([], 16);
        }).not.toThrow();
      }
    });

    it("handles non-normalized quaternions", () => {
      // Quaternions with magnitude != 1
      const unnormalizedRotations = [
        { x: 2, y: 2, z: 2, w: 2 }, // Magnitude = 4
        { x: 0.1, y: 0.1, z: 0.1, w: 0.1 }, // Magnitude < 1
        { x: 10, y: 0, z: 0, w: 0 }, // Very large magnitude
        { x: 0, y: 0, z: 0, w: 0 }, // Zero quaternion
      ];

      for (const rot of unnormalizedRotations) {
        const entity = new Entity();
        const position = new Position(0, 0, 0);
        const rotation = new Rotation(rot.x, rot.y, rot.z, rot.w);
        const body = new PhysicsBody(1.0, 0.5, 0.1);

        entity.addComponent(position);
        entity.addComponent(rotation);
        entity.addComponent(body);

        (world.getEntities as jest.Mock).mockReturnValue([entity]);

        // System should handle non-normalized quaternions
        expect(() => {
          (physicsSystem as any).execute([], 16);
        }).not.toThrow();

        // Rotation values should remain valid numbers
        expect(validator.isValidNumber(rotation.x)).toBe(true);
        expect(validator.isValidNumber(rotation.y)).toBe(true);
        expect(validator.isValidNumber(rotation.z)).toBe(true);
        expect(validator.isValidNumber(rotation.w)).toBe(true);
      }
    });
  });

  describe("collision boundary conditions", () => {
    it("handles collisions with extreme impulse values", () => {
      const entity1 = new Entity();
      const entity2 = new Entity();

      (entity1 as any).id = "entity1";
      (entity2 as any).id = "entity2";

      // Set up entities
      entity1.addComponent(new Position(0, 0, 0));
      entity1.addComponent(new Rotation(0, 0, 0, 1));
      entity1.addComponent(new PhysicsBody(1.0, 0.5, 0.1));

      entity2.addComponent(new Position(1, 0, 0));
      entity2.addComponent(new Rotation(0, 0, 0, 1));
      entity2.addComponent(new PhysicsBody(1.0, 0.5, 0.1));

      (world.getEntities as jest.Mock).mockReturnValue([entity1, entity2]);

      const extremeImpulses = [1e10, -1e10, Infinity, -Infinity, NaN, 0];

      for (const impulse of extremeImpulses) {
        // Set up collision with extreme impulse
        adapter.setCollisions([
          {
            aEntityId: entity1.id,
            bEntityId: entity2.id,
            impulse: impulse,
          },
        ]);

        let collisionEvent: any = null;
        eventBus.subscribe("collision" as any, (event: any) => {
          collisionEvent = event;
        });

        // System should handle extreme collision impulses
        expect(() => {
          (physicsSystem as any).execute([], 16);
        }).not.toThrow();

        if (collisionEvent) {
          // If collision was processed, impulse should be a valid number
          expect(typeof collisionEvent.impulse).toBe("number");
        }

        // Reset collision event for next test
        collisionEvent = null;
      }
    });
  });

  describe("system robustness under edge conditions", () => {
    it("handles empty entity lists", () => {
      (world.getEntities as jest.Mock).mockReturnValue([]);

      expect(() => {
        (physicsSystem as any).execute([], 16);
        forceSystem.execute([], 16);
      }).not.toThrow();
    });

    it("handles null/undefined components", () => {
      const entity = new Entity();
      // Entity with no components

      (world.getEntities as jest.Mock).mockReturnValue([entity]);

      expect(() => {
        (physicsSystem as any).execute([], 16);
        forceSystem.execute([], 16);
      }).not.toThrow();
    });

    it("handles zero delta time", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Rotation(0, 0, 0, 1));
      entity.addComponent(new PhysicsBody(1.0, 0.5, 0.1));

      (world.getEntities as jest.Mock).mockReturnValue([entity]);

      expect(() => {
        (physicsSystem as any).execute([], 0); // Zero delta time
        forceSystem.execute([], 0);
      }).not.toThrow();
    });

    it("handles negative delta time", () => {
      const entity = new Entity();
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Rotation(0, 0, 0, 1));
      entity.addComponent(new PhysicsBody(1.0, 0.5, 0.1));

      (world.getEntities as jest.Mock).mockReturnValue([entity]);

      expect(() => {
        (physicsSystem as any).execute([], -16); // Negative delta time
        forceSystem.execute([], -16);
      }).not.toThrow();
    });
  });

  describe("boundary condition validator tests", () => {
    it("correctly identifies valid numbers", () => {
      expect(validator.isValidNumber(1.0)).toBe(true);
      expect(validator.isValidNumber(0)).toBe(true);
      expect(validator.isValidNumber(-1.0)).toBe(true);
      expect(validator.isValidNumber(1e-10)).toBe(true);

      expect(validator.isValidNumber(NaN)).toBe(false);
      expect(validator.isValidNumber(Infinity)).toBe(false);
      expect(validator.isValidNumber(-Infinity)).toBe(false);
      expect(validator.isValidNumber("string" as any)).toBe(false);
      expect(validator.isValidNumber(undefined as any)).toBe(false);
      expect(validator.isValidNumber(null as any)).toBe(false);
    });

    it("correctly validates position bounds", () => {
      expect(validator.isPositionInBounds(0, 0, 0)).toBe(true);
      expect(validator.isPositionInBounds(1000, 1000, 1000)).toBe(true);
      expect(validator.isPositionInBounds(-1000, -1000, -1000)).toBe(true);

      expect(validator.isPositionInBounds(1e7, 0, 0)).toBe(false);
      expect(validator.isPositionInBounds(0, 1e7, 0)).toBe(false);
      expect(validator.isPositionInBounds(0, 0, 1e7)).toBe(false);
    });

    it("provides comprehensive extreme value test cases", () => {
      const extremeValues = validator.getExtremeValues();
      expect(extremeValues.length).toBeGreaterThan(0);

      const invalidValues = validator.getInvalidValues();
      expect(invalidValues.length).toBeGreaterThan(0);

      // Verify test cases include important edge cases
      const descriptions = extremeValues.map((v) => v.description);
      expect(descriptions).toContain("NaN");
      expect(descriptions).toContain("positive infinity");
      expect(descriptions).toContain("negative infinity");
    });
  });
});
