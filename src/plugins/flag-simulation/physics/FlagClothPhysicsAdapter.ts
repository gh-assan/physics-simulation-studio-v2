/**
 * FlagClothPhysicsAdapter
 *
 * Encapsulates all cloth physics logic:
 * - Force application (wind, gravity)
 * - Constraint solving (PBD - Position Based Dynamics)
 * - Integration (semi-implicit Euler, Verlet)
 *
 * This adapter isolates domain-specific cloth physics from systems,
 * following the same pattern as SolarSystemPhysicsAdapter and PhysicsEngineAdapter.
 *
 * Responsibilities:
 * - Store cloth state (positions, velocities, forces, masses)
 * - Apply external forces each frame
 * - Solve constraints to maintain cloth structure
 * - Integrate velocities and positions
 * - Provide query methods for metrics/debug
 */

export interface ClothState {
  positions: Float32Array;
  velocities: Float32Array;
  forces: Float32Array;
  masses: Float32Array;
  pinnedIndices: number[];
  gravityScale: number;
  windSpeed: number;
  windVariation: number;
  damping: number;
  constraintIterations: number;
  structuralConstraints: any[];
  shearConstraints: any[];
  bendConstraints: any[];
}

export class FlagClothPhysicsAdapter {
  private metadata: any;
  private windSeed = 12345; // Fixed seed for deterministic wind
  private gravityAccel = -9.81; // m/s^2

  constructor(metadata: any) {
    this.metadata = metadata;
  }

  /**
   * Get current cloth state
   */
  public getClothState(): ClothState {
    return {
      positions: this.metadata.positions,
      velocities: this.metadata.velocities,
      forces: this.metadata.forces,
      masses: this.metadata.masses,
      pinnedIndices: this.metadata.pinnedIndices,
      gravityScale: this.metadata.gravityScale,
      windSpeed: this.metadata.windSpeed,
      windVariation: this.metadata.windVariation,
      damping: this.metadata.damping,
      constraintIterations: this.metadata.constraintIterations,
      structuralConstraints: this.metadata.structuralConstraints,
      shearConstraints: this.metadata.shearConstraints,
      bendConstraints: this.metadata.bendConstraints,
    };
  }

  /**
   * Apply external forces (wind, gravity) to all vertices
   * Called once per frame before constraint solving
   */
  public applyForces(_dt: number): void {
    const meta = this.metadata;
    const windSpeed = meta.windSpeed ?? 5.0;
    const windVariation = meta.windVariation ?? 0.3;
    const gravityScale = meta.gravityScale ?? 1.0;

    for (let i = 0; i < meta.vertexCount; i++) {
      // Skip pinned vertices
      if (meta.pinnedIndices.includes(i)) {
        continue;
      }

      const mass = meta.masses[i];
      const forceIdx = i * 3;

      // === Gravity ===
      // F = m * a (but stored as acceleration * mass in force accumulator)
      const gravityForce = mass * this.gravityAccel * gravityScale;
      meta.forces[forceIdx + 1] += gravityForce; // Y direction

      // === Wind ===
      // Seeded pseudo-random: deterministic based on vertex index
      const windX = this.seededRandom(i, 0);
      const windZ = this.seededRandom(i, 1);

      const windBase = windSpeed * mass;
      const windVar = windVariation * windBase;

      meta.forces[forceIdx] += windBase * windX + windVar * (windX - 0.5); // X
      meta.forces[forceIdx + 2] += windBase * windZ + windVar * (windZ - 0.5); // Z
    }
  }

  /**
   * Solve constraints using Position Based Dynamics (PBD)
   * Maintains cloth structure through iterative constraint satisfaction
   */
  public solveConstraints(): void {
    const meta = this.metadata;
    const iterations = meta.constraintIterations ?? 8;

    for (let iter = 0; iter < iterations; iter++) {
      this.solveConstraintGroup(meta.structuralConstraints, meta.stiffnessStructural ?? 800);
      this.solveConstraintGroup(meta.shearConstraints, meta.stiffnessShear ?? 600);
      this.solveConstraintGroup(meta.bendConstraints, meta.stiffnessBend ?? 300);
    }
  }

  /**
   * Solve a group of constraints with given stiffness
   * NOTE: Stiffness is currently not used in the PBD algorithm.
   * The solver uses the basic PBD constraint satisfaction method.
   */
  private solveConstraintGroup(constraints: any[], stiffness: number): void {
    if (!constraints || constraints.length === 0) return;

    const meta = this.metadata;
    const positions = meta.positions;

    for (const constraint of constraints) {
      // Handle both v1/v2 (ClothConstraint) and p1/p2 naming conventions
      const p1 = constraint.v1 ?? constraint.p1;
      const p2 = constraint.v2 ?? constraint.p2;
      const restLength = constraint.restLength;

      if (p1 === undefined || p2 === undefined) continue;

      // Current positions
      const x1 = positions[p1 * 3];
      const y1 = positions[p1 * 3 + 1];
      const z1 = positions[p1 * 3 + 2];

      const x2 = positions[p2 * 3];
      const y2 = positions[p2 * 3 + 1];
      const z2 = positions[p2 * 3 + 2];

      // Edge vector
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dz = z2 - z1;

      // Current length
      const currentLength = Math.sqrt(dx * dx + dy * dy + dz * dz);

      // Skip if length is zero (degenerate)
      if (currentLength < 1e-6) continue;

      // Constraint error and correction using basic PBD
      const correction = (currentLength - restLength) / currentLength;

      // Correction delta - split between vertices
      const cdx = (dx * correction) / 2;
      const cdy = (dy * correction) / 2;
      const cdz = (dz * correction) / 2;

      // Apply correction to vertices (skip pinned)
      const p1Pinned = meta.pinnedIndices.includes(p1);
      const p2Pinned = meta.pinnedIndices.includes(p2);

      if (!p1Pinned) {
        positions[p1 * 3] += cdx;
        positions[p1 * 3 + 1] += cdy;
        positions[p1 * 3 + 2] += cdz;
      }

      if (!p2Pinned) {
        positions[p2 * 3] -= cdx;
        positions[p2 * 3 + 1] -= cdy;
        positions[p2 * 3 + 2] -= cdz;
      }
    }
  }

  /**
   * Integrate velocities and positions using semi-implicit Euler
   * Updates positions based on velocities and accelerations
   */
  public integrate(dt: number): void {
    const meta = this.metadata;
    const damping = meta.damping ?? 0.02;
    const positions = meta.positions;
    const velocities = meta.velocities;
    const forces = meta.forces;
    const masses = meta.masses;

    for (let i = 0; i < meta.vertexCount; i++) {
      // Skip pinned vertices
      if (meta.pinnedIndices.includes(i)) {
        velocities[i * 3] = 0;
        velocities[i * 3 + 1] = 0;
        velocities[i * 3 + 2] = 0;
        continue;
      }

      const idx = i * 3;
      const mass = masses[i];

      // Semi-implicit Euler:
      // 1. Update velocities: v += (f/m) * dt (with damping)
      // 2. Update positions: p += v * dt

      // Acceleration = force / mass
      velocities[idx] = (velocities[idx] + (forces[idx] / mass) * dt) * (1 - damping);
      velocities[idx + 1] = (velocities[idx + 1] + (forces[idx + 1] / mass) * dt) * (1 - damping);
      velocities[idx + 2] = (velocities[idx + 2] + (forces[idx + 2] / mass) * dt) * (1 - damping);

      // Update positions
      positions[idx] += velocities[idx] * dt;
      positions[idx + 1] += velocities[idx + 1] * dt;
      positions[idx + 2] += velocities[idx + 2] * dt;
    }
  }

  /**
   * Clear forces for next frame
   * Called after integration to reset accumulator
   */
  public clearForces(): void {
    this.metadata.forces.fill(0);
  }

  /**
   * Execute complete physics step: forces -> constraints -> integrate -> clear
   * This is the main entry point for systems
   */
  public step(dt: number): void {
    this.applyForces(dt);
    this.solveConstraints();
    this.integrate(dt);
    this.clearForces();
  }

  /**
   * Get metrics for diagnostics/telemetry
   */
  public getMetrics(): any {
    const meta = this.metadata;
    let totalKineticEnergy = 0;

    for (let i = 0; i < meta.vertexCount; i++) {
      if (meta.pinnedIndices.includes(i)) continue;

      const idx = i * 3;
      const vx = meta.velocities[idx];
      const vy = meta.velocities[idx + 1];
      const vz = meta.velocities[idx + 2];
      const m = meta.masses[i];

      totalKineticEnergy += 0.5 * m * (vx * vx + vy * vy + vz * vz);
    }

    return {
      vertexCount: meta.vertexCount,
      constraintCount: (meta.structuralConstraints?.length ?? 0) + (meta.shearConstraints?.length ?? 0) + (meta.bendConstraints?.length ?? 0),
      kineticEnergy: totalKineticEnergy,
      pinnedCount: meta.pinnedIndices.length,
    };
  }

  /**
   * Deterministic pseudo-random number in [0, 1)
   * Based on vertex index and component (for independent variation per axis)
   */
  private seededRandom(vertexIndex: number, componentAxis: number): number {
    // Simple linear congruential generator with fixed seed
    let seed = ((this.windSeed * 1103515245 + 12345 + vertexIndex * 73856093 + componentAxis * 19349663) >>> 0) as any; // Ensure positive 32-bit integer
    return (seed / 0x80000000) % 1.0;
  }
}
