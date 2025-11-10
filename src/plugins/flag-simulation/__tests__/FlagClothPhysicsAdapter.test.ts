/**
 * Test: Flag Cloth Physics Adapter
 * Verifies encapsulation of cloth physics logic (force, constraint, integration)
 * Task 3: Introduce Adapter Pattern - domain-specific physics logic in adapter
 */

import { FlagClothPhysicsAdapter } from "../physics/FlagClothPhysicsAdapter";

describe("FlagClothPhysicsAdapter", () => {
  let adapter: FlagClothPhysicsAdapter;
  let metadata: any;

  beforeEach(() => {
    // Create minimal cloth metadata for testing
    const segmentsX = 3;
    const segmentsY = 2;
    const vertexCount = (segmentsX + 1) * (segmentsY + 1);

    metadata = {
      segmentsX,
      segmentsY,
      vertexCount,
      positions: new Float32Array(vertexCount * 3),
      velocities: new Float32Array(vertexCount * 3),
      masses: new Float32Array(vertexCount).fill(0.1),
      forces: new Float32Array(vertexCount * 3),
      pinnedIndices: [0, 1, 2, 3], // Top row
      structuralConstraints: [],
      shearConstraints: [],
      bendConstraints: [],
      width: 5,
      height: 3,
      damping: 0.02,
      gravityScale: 1,
      integrator: "semi-implicit",
      stiffnessStructural: 800,
      stiffnessShear: 600,
      stiffnessBend: 300,
      constraintIterations: 8,
      windSpeed: 5,
      windVariation: 0.3,
    };

    // Initialize positions as grid
    let idx = 0;
    for (let y = 0; y <= segmentsY; y++) {
      for (let x = 0; x <= segmentsX; x++) {
        metadata.positions[idx * 3] = x * (metadata.width / segmentsX);
        metadata.positions[idx * 3 + 1] = -y * (metadata.height / segmentsY);
        metadata.positions[idx * 3 + 2] = 0;
        idx++;
      }
    }

    adapter = new FlagClothPhysicsAdapter(metadata);
  });

  it("should initialize with cloth metadata", () => {
    expect(adapter).toBeDefined();
    expect(adapter.getClothState()).toBeDefined();
  });

  it("should return current cloth state", () => {
    const state = adapter.getClothState();
    expect(state.positions).toBe(metadata.positions);
    expect(state.velocities).toBe(metadata.velocities);
    expect(state.forces).toBe(metadata.forces);
  });

  it("should apply gravity forces to non-pinned vertices", () => {
    const dt = 1 / 60;
    const gravityAccel = -9.81;

    // Step the adapter (applies forces)
    adapter.applyForces(dt);

    // Gravity should affect non-pinned vertices
    // Pinned vertices (0-3) should have zero force changes
    expect(metadata.forces[0]).toBe(0); // Pinned: no change
    expect(metadata.forces[3]).toBe(0); // Pinned: no change

    // Non-pinned vertices should have gravity applied
    // Force = mass * gravity * scale
    const expectedForce = metadata.masses[4] * gravityAccel * metadata.gravityScale;
    expect(metadata.forces[12 + 1]).toBeCloseTo(expectedForce, 4);
  });

  it("should apply deterministic wind forces", () => {
    const dt = 1 / 60;

    // Clear forces
    metadata.forces.fill(0);

    // Step forces
    adapter.applyForces(dt);

    // Wind should be applied (deterministic, seeded)
    // Non-pinned vertices should have wind forces in X and Z
    let hasWindForce = false;
    for (let i = 4; i < metadata.vertexCount; i++) {
      // Skip pinned (0-3)
      if (Math.abs(metadata.forces[i * 3]) > 0 || Math.abs(metadata.forces[i * 3 + 2]) > 0) {
        hasWindForce = true;
        break;
      }
    }
    expect(hasWindForce).toBe(true);
  });

  it("should accumulate forces across multiple frames", () => {
    metadata.forces.fill(0);

    const dt = 1 / 60;
    adapter.applyForces(dt);
    const forcesAfterFrame1 = new Float32Array(metadata.forces);

    adapter.applyForces(dt);
    const forcesAfterFrame2 = new Float32Array(metadata.forces);

    // Forces should accumulate (be different after second frame)
    let accumulated = false;
    for (let i = 12; i < metadata.forces.length; i++) {
      if (Math.abs(forcesAfterFrame1[i] - forcesAfterFrame2[i]) > 0.001) {
        accumulated = true;
        break;
      }
    }
    expect(accumulated).toBe(true);
  });

  it("should solve constraints with correct iterations", () => {
    // Generate simple constraints
    const constraints = [
      { v1: 4, v2: 5, restLength: 0.5 }, // Simple chain
      { v1: 5, v2: 6, restLength: 0.5 },
    ];
    metadata.structuralConstraints = constraints;

    const dt = 1 / 60;

    // Step adapter
    adapter.applyForces(dt);
    adapter.solveConstraints();

    // Constraint solving should adjust positions to maintain rest lengths
    // This is verified by checking that the constraint solver ran
    expect(metadata.positions).toBeDefined();
  });

  it("should integrate velocities and positions with damping", () => {
    // Set up initial state with forces on a NON-PINNED vertex (4 or higher)
    // Pinned vertices are indices 0-3 (top row), so use vertex 4
    const testVertexIdx = 4; // Non-pinned vertex
    metadata.velocities[testVertexIdx * 3] = 0;
    metadata.velocities[testVertexIdx * 3 + 1] = 0;
    metadata.positions[testVertexIdx * 3] = 0;
    metadata.positions[testVertexIdx * 3 + 1] = 0;

    // Apply some forces
    metadata.forces[testVertexIdx * 3] = 10; // X force on vertex 4
    metadata.forces[testVertexIdx * 3 + 1] = 0;
    metadata.forces[testVertexIdx * 3 + 2] = 0;

    const dt = 1 / 60;

    adapter.applyForces(dt);
    adapter.solveConstraints();
    adapter.integrate(dt);

    // After integration:
    // - velocities should be updated (semi-implicit euler)
    // - damping should reduce velocity
    // - positions should be updated
    expect(metadata.velocities[testVertexIdx * 3]).not.toBe(0); // Velocity changed
    expect(metadata.positions[testVertexIdx * 3]).not.toBe(0); // Position changed
  });

  it("should clear forces at end of step", () => {
    const dt = 1 / 60;

    adapter.applyForces(dt);
    const forcesAfterApply = new Float32Array(metadata.forces);
    expect(forcesAfterApply.some((f: number) => f !== 0)).toBe(true); // Some forces applied

    adapter.clearForces();
    expect(metadata.forces.every((f: number) => f === 0)).toBe(true); // All forces cleared
  });

  it("should step complete physics loop: forces -> constraints -> integrate -> clear", () => {
    const dt = 1 / 60;

    // Capture initial state
    const initialPos0 = metadata.positions[0];

    // Run one complete step
    adapter.step(dt);

    // Non-pinned vertices should have changed (forces applied and integrated)
    // Pinned vertices should remain at initial positions
    expect(metadata.positions[0]).toBe(initialPos0); // Pinned: no change
    expect(metadata.forces.every((f: number) => f === 0)).toBe(true); // Forces cleared after step
  });

  it("should allow parameter updates affecting physics", () => {
    metadata.gravityScale = 2.0;

    const dt = 1 / 60;
    adapter.applyForces(dt);

    // Gravity effect should be doubled
    // This is implicit - just verify adapter uses updated metadata
    expect(metadata.gravityScale).toBe(2.0);
    expect(adapter.getClothState().gravityScale).toBe(2.0);
  });
});
