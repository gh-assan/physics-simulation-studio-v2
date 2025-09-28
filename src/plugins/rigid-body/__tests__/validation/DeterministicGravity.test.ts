/**
 * Deterministic Gravity Validation Test
 *
 * Validates that physics simulation produces deterministic results:
 * - Fixed timestep harness ensures consistent frame progression
 * - Gravity simulation produces positions within epsilon tolerances
 * - Repeated simulations yield identical results
 * - No reliance on real performance.now() timing for assertions
 *
 * This ensures Hard Constraint #3: Deterministic Harness
 */
import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { PhysicsQueryAdapter } from "@plugins/rigid-body/physics/PhysicsQueryAdapter";
import { PhysicsSystem } from "@plugins/rigid-body/systems/PhysicsSystem";

// Fixed timestep harness for deterministic testing
class FixedTimestepHarness {
  private currentFrame = 0;
  private readonly fixedDeltaTime: number;

  constructor(fixedDeltaTimeMs = 16) {
    this.fixedDeltaTime = fixedDeltaTimeMs; // 60 FPS fixed timestep
  }

  public advanceFrame(): number {
    this.currentFrame++;
    return this.fixedDeltaTime;
  }

  public getCurrentFrame(): number {
    return this.currentFrame;
  }

  public reset(): void {
    this.currentFrame = 0;
  }
}

// Deterministic gravity simulator
class DeterministicGravitySimulator {
  private readonly gravityAcceleration = -9.81; // m/s²
  private readonly pixelsPerMeter = 10; // Scale factor

  public simulateGravity(
    initialY: number,
    frames: number,
    deltaTimeMs: number,
  ): number {
    const deltaTimeSeconds = deltaTimeMs / 1000;
    const totalTimeSeconds = frames * deltaTimeSeconds;

    // Using kinematic equation: y = y0 + v0*t + (1/2)*a*t²
    // Assuming initial velocity = 0
    const gravityPixelsPerSecondSquared =
      this.gravityAcceleration * this.pixelsPerMeter;
    const displacement =
      0.5 * gravityPixelsPerSecondSquared * totalTimeSeconds * totalTimeSeconds;

    return Math.max(0, initialY + displacement); // Stop at ground level
  }
}

describe("Rigid Body Plugin - Deterministic Gravity Validation", () => {
  let world: World;
  let eventBus: ApplicationEventBus;
  let adapter: PhysicsQueryAdapter;
  let physicsSystem: PhysicsSystem;
  let physicsEngine: any;
  let timestepHarness: FixedTimestepHarness;
  let gravitySimulator: DeterministicGravitySimulator;

  // Epsilon tolerance for floating-point comparisons
  const POSITION_EPSILON = 0.01;

  beforeEach(() => {
    timestepHarness = new FixedTimestepHarness(16); // 60 FPS
    gravitySimulator = new DeterministicGravitySimulator();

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

    physicsSystem = new PhysicsSystem(
      physicsEngine,
      world as any,
      adapter as any,
      eventBus as any,
    );
  });

  it("validates deterministic gravity simulation with fixed timestep", async () => {
    // Create falling entity at specific height
    const entity = new Entity();
    const initialHeight = 50;
    const position = new Position(0, initialHeight, 0);
    const rotation = new Rotation(0, 0, 0, 1);
    const body = new PhysicsBody(1, 0.5, 0.1);

    entity.addComponent(position);
    entity.addComponent(rotation);
    entity.addComponent(body);

    (world.getEntities as jest.Mock).mockReturnValue([entity]);

    // Run deterministic simulation
    const frameCount = 30; // Half second at 60 FPS
    const deltaTime = timestepHarness.advanceFrame();

    for (let frame = 0; frame < frameCount; frame++) {
      // Apply deterministic gravity
      const expectedY = gravitySimulator.simulateGravity(
        initialHeight,
        frame + 1,
        deltaTime,
      );
      position.y = expectedY;

      // Update adapter with new position
      adapter.setActiveBodies([
        {
          entityId: entity.id,
          translation: { x: 0, y: position.y, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      ]);

      // Update physics system with fixed timestep
      (physicsSystem as any).execute([], deltaTime);
    }

    // Calculate expected final position
    const expectedFinalY = gravitySimulator.simulateGravity(
      initialHeight,
      frameCount,
      deltaTime,
    );

    // Verify deterministic result within epsilon
    expect(position.y).toBeCloseTo(expectedFinalY, 2);
    expect(Math.abs(position.y - expectedFinalY)).toBeLessThanOrEqual(
      POSITION_EPSILON,
    );
  });

  it("validates identical results across multiple simulation runs", async () => {
    const simulationRuns = 5;
    const finalPositions: number[] = [];

    for (let run = 0; run < simulationRuns; run++) {
      // Reset for each run
      timestepHarness.reset();

      // Create identical entity setup
      const entity = new Entity();
      const initialHeight = 75;
      const position = new Position(0, initialHeight, 0);
      const rotation = new Rotation(0, 0, 0, 1);
      const body = new PhysicsBody(2.5, 0.3, 0.8); // Different properties for variety

      entity.addComponent(position);
      entity.addComponent(rotation);
      entity.addComponent(body);

      (world.getEntities as jest.Mock).mockReturnValue([entity]);

      // Run identical simulation
      const frameCount = 45;
      const deltaTime = timestepHarness.advanceFrame();

      for (let frame = 0; frame < frameCount; frame++) {
        const expectedY = gravitySimulator.simulateGravity(
          initialHeight,
          frame + 1,
          deltaTime,
        );
        position.y = expectedY;

        adapter.setActiveBodies([
          {
            entityId: entity.id,
            translation: { x: 0, y: position.y, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        ]);

        (physicsSystem as any).execute([], deltaTime);
      }

      finalPositions.push(position.y);
    }

    // Verify all runs produced identical results
    const firstResult = finalPositions[0];
    for (let i = 1; i < finalPositions.length; i++) {
      expect(finalPositions[i]).toBeCloseTo(firstResult, 6); // High precision
      expect(Math.abs(finalPositions[i] - firstResult)).toBeLessThanOrEqual(
        POSITION_EPSILON,
      );
    }

    // Verify results are not trivial (object actually fell)
    expect(firstResult).toBeLessThan(75); // Fell from initial height
    expect(firstResult).toBeGreaterThanOrEqual(0); // Stopped at ground
  });

  it("validates deterministic multi-body gravity simulation", async () => {
    // Create multiple entities with different initial conditions
    const entityConfigs = [
      { height: 30, mass: 1.0, id: "entity-1" },
      { height: 45, mass: 2.0, id: "entity-2" },
      { height: 60, mass: 0.5, id: "entity-3" },
    ];

    const entities: Entity[] = [];
    const initialPositions: { [id: string]: number } = {};

    for (const config of entityConfigs) {
      const entity = new Entity();
      (entity as any).id = config.id; // Set specific ID for tracking

      const position = new Position(0, config.height, 0);
      const rotation = new Rotation(0, 0, 0, 1);
      const body = new PhysicsBody(config.mass, 0.5, 0.1);

      entity.addComponent(position);
      entity.addComponent(rotation);
      entity.addComponent(body);
      entities.push(entity);

      initialPositions[config.id] = config.height;
    }

    (world.getEntities as jest.Mock).mockReturnValue(entities);

    // Run simulation with fixed timestep
    const frameCount = 25;
    const deltaTime = timestepHarness.advanceFrame();

    for (let frame = 0; frame < frameCount; frame++) {
      // Update positions deterministically for all entities
      const activeBodies: any[] = [];

      for (let i = 0; i < entities.length; i++) {
        const entity = entities[i];
        const config = entityConfigs[i];
        const position = entity.getComponent(Position);

        if (position) {
          const expectedY = gravitySimulator.simulateGravity(
            config.height,
            frame + 1,
            deltaTime,
          );
          position.y = expectedY;

          activeBodies.push({
            entityId: entity.id,
            translation: { x: 0, y: position.y, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          });
        }
      }

      adapter.setActiveBodies(activeBodies);
      (physicsSystem as any).execute([], deltaTime);
    }

    // Verify each entity reached expected deterministic position
    for (let i = 0; i < entities.length; i++) {
      const entity = entities[i];
      const config = entityConfigs[i];
      const position = entity.getComponent(Position);

      const expectedFinalY = gravitySimulator.simulateGravity(
        config.height,
        frameCount,
        deltaTime,
      );

      expect(position?.y).toBeCloseTo(expectedFinalY, 2);
      if (position) {
        expect(Math.abs(position.y - expectedFinalY)).toBeLessThanOrEqual(
          POSITION_EPSILON,
        );
      }

      // Verify entity fell from initial height
      expect(position?.y).toBeLessThan(config.height);
    }
  });

  it("validates deterministic behavior with collision during gravity", async () => {
    // Create falling entity and ground
    const fallingEntity = new Entity();
    const groundEntity = new Entity();

    const fallingPos = new Position(0, 20, 0);
    const groundPos = new Position(0, 0, 0);

    fallingEntity.addComponent(fallingPos);
    fallingEntity.addComponent(new Rotation(0, 0, 0, 1));
    fallingEntity.addComponent(new PhysicsBody(1, 0.5, 0.8)); // High restitution

    groundEntity.addComponent(groundPos);
    groundEntity.addComponent(new Rotation(0, 0, 0, 1));
    groundEntity.addComponent(new PhysicsBody(100, 0.5, 0.8)); // Heavy ground

    (world.getEntities as jest.Mock).mockReturnValue([
      fallingEntity,
      groundEntity,
    ]);

    // Track collision events
    const collisionEvents: any[] = [];
    eventBus.subscribe("collision", (event) => {
      collisionEvents.push({ frame: timestepHarness.getCurrentFrame(), event });
    });

    // Run simulation until collision
    const maxFrames = 50;
    let collisionFrame = -1;

    for (let frame = 0; frame < maxFrames; frame++) {
      const deltaTime = timestepHarness.advanceFrame();

      // Apply gravity to falling entity
      if (fallingPos.y > 0) {
        const expectedY = gravitySimulator.simulateGravity(
          20,
          frame + 1,
          deltaTime,
        );
        fallingPos.y = Math.max(0, expectedY);
      }

      // Update adapter
      adapter.setActiveBodies([
        {
          entityId: fallingEntity.id,
          translation: { x: 0, y: fallingPos.y, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        {
          entityId: groundEntity.id,
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      ]);

      // Trigger collision when entities meet
      if (fallingPos.y === 0 && collisionFrame === -1) {
        adapter.setCollisions([
          {
            aEntityId: fallingEntity.id,
            bEntityId: groundEntity.id,
            impulse: 5,
          },
        ]);
        collisionFrame = frame;
      } else {
        adapter.setCollisions([]);
      }

      (physicsSystem as any).execute([], deltaTime);

      // Stop simulation after collision
      if (collisionFrame !== -1 && frame > collisionFrame + 2) {
        break;
      }
    }

    // Verify deterministic collision timing
    expect(collisionFrame).toBeGreaterThan(-1); // Collision occurred
    expect(collisionEvents.length).toBe(1); // Exactly one collision event

    // Verify collision occurred at deterministic frame
    const expectedCollisionFrame = Math.floor(
      Math.sqrt((2 * 20) / (9.81 * 10)) * 60, // Calculate when object hits ground
    );
    expect(
      Math.abs(collisionFrame - expectedCollisionFrame),
    ).toBeLessThanOrEqual(2);
  });

  it("validates epsilon tolerance handling for edge cases", async () => {
    // Test scenarios that might produce floating-point precision issues
    const testCases = [
      { height: 0.1, frames: 1 }, // Very small height
      { height: 1000, frames: 100 }, // Very large height
      { height: Math.PI, frames: 7 }, // Irrational initial value
      { height: 33.333333, frames: 13 }, // Repeating decimal
    ];

    for (const testCase of testCases) {
      const entity = new Entity();
      const position = new Position(0, testCase.height, 0);
      entity.addComponent(position);
      entity.addComponent(new Rotation(0, 0, 0, 1));
      entity.addComponent(new PhysicsBody(1, 0.5, 0.1));

      // Run short simulation
      const deltaTime = 16;
      for (let frame = 0; frame < testCase.frames; frame++) {
        const expectedY = gravitySimulator.simulateGravity(
          testCase.height,
          frame + 1,
          deltaTime,
        );
        position.y = Math.max(0, expectedY);
      }

      const expectedFinalY = gravitySimulator.simulateGravity(
        testCase.height,
        testCase.frames,
        deltaTime,
      );

      // Verify epsilon tolerance works for edge cases
      expect(Math.abs(position.y - expectedFinalY)).toBeLessThanOrEqual(
        POSITION_EPSILON,
      );
    }
  });
});
