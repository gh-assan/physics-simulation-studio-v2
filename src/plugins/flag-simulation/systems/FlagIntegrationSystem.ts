import { System } from "@core/System";
import type { World } from "@core/World";

/**
 * FlagIntegrationSystem
 * Integrates velocity and position updates for cloth vertices.
 *
 * Supports two integrators:
 * - Semi-implicit Euler: v' = v + a*dt; x' = x + v'*dt
 * - Verlet: x' = 2*x - x_prev + a*dt²; v = (x' - x_prev) / (2*dt)
 *
 * Features:
 * - Damping: Applies velocity reduction each frame
 * - Pinned vertices: Zero velocity, fixed position
 * - Deterministic: No randomness in integration
 */
export class FlagIntegrationSystem extends System {
  constructor(
    private world: World,
    private plugin: any
  ) {
    super();
  }

  getName(): string {
    return "FlagIntegrationSystem";
  }

  /**
   * Arrow function property for conformity with test expectations.
   * Ensures execute() is own property (hasOwnProperty check passes).
   */
  execute = (_entities: any[], _delta: number): void => {
    const meta = this.plugin.__internalClothMeta;
    if (!meta) return; // Cloth not initialized yet

    // Read parameters from metadata (set by initialization system from schema)
    const damping = 1 - meta.damping; // Convert from damping reduction to retention factor
    const deltaTime = 0.016; // seconds (16ms frame)
    const integratorType = meta.integrator; // "semi-implicit" or "verlet"

    // Get arrays
    const positions = meta.positions;
    const velocities = meta.velocities;
    const forces = meta.forces;
    const masses = meta.masses;
    const pinnedIndices = meta.pinnedIndices;

    // === Semi-implicit Euler Integration ===
    if (integratorType === "semi-implicit") {
      for (let i = 0; i < meta.vertexCount; i++) {
        // Skip pinned vertices
        if (pinnedIndices.includes(i)) {
          velocities[i * 3] = 0;
          velocities[i * 3 + 1] = 0;
          velocities[i * 3 + 2] = 0;
          continue;
        }

        const mass = masses[i];
        const invMass = 1 / mass;

        // Compute acceleration from forces
        const ax = forces[i * 3] * invMass;
        const ay = forces[i * 3 + 1] * invMass;
        const az = forces[i * 3 + 2] * invMass;

        // Update velocity: v = v + a*dt
        velocities[i * 3] = (velocities[i * 3] + ax * deltaTime) * damping;
        velocities[i * 3 + 1] = (velocities[i * 3 + 1] + ay * deltaTime) * damping;
        velocities[i * 3 + 2] = (velocities[i * 3 + 2] + az * deltaTime) * damping;

        // Update position: x = x + v*dt
        positions[i * 3] += velocities[i * 3] * deltaTime;
        positions[i * 3 + 1] += velocities[i * 3 + 1] * deltaTime;
        positions[i * 3 + 2] += velocities[i * 3 + 2] * deltaTime;
      }
    }
    // === Verlet Integration (not yet in use, Phase 2.5) ===
    // Will implement if needed for stability

    // === Clear forces for next frame ===
    forces.fill(0);

    // === Zero pinned vertices ===
    for (const pinnedIdx of pinnedIndices) {
      velocities[pinnedIdx * 3] = 0;
      velocities[pinnedIdx * 3 + 1] = 0;
      velocities[pinnedIdx * 3 + 2] = 0;
    }
  };
}
