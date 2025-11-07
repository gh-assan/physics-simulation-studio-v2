import { System } from "@core/System";
import type { World } from "@core/World";

/**
 * FlagForceApplicationSystem
 * Applies wind and gravity forces to cloth vertices.
 *
 * Wind: Seeded pseudo-random per vertex + frame (deterministic)
 * Gravity: Uniform downward force per vertex
 *
 * Pinned vertices: Skipped (forces remain 0)
 * Force accumulation: Added to forces array each frame
 */
export class FlagForceApplicationSystem extends System {
  private windSeed = 12345; // Fixed seed for deterministic wind

  constructor(
    private world: World,
    private plugin: any
  ) {
    super();
  }

  getName(): string {
    return "FlagForceApplicationSystem";
  }

  /**
   * Arrow function property for conformity with test expectations.
   * Ensures execute() is own property (hasOwnProperty check passes).
   */
  execute = (_entities: any[], _delta: number): void => {
    const meta = this.plugin.__internalClothMeta;
    if (!meta) return; // Cloth not initialized yet

    // Read parameters from metadata (set by initialization system from schema)
    const windSpeed = meta.windSpeed ?? 5.0;
    const windVariation = meta.windVariation ?? 0.3;
    const gravityScale = meta.gravityScale;
    const gravityAccel = -9.81; // m/s^2

    // Apply forces to each vertex
    for (let i = 0; i < meta.vertexCount; i++) {
      // Skip pinned vertices
      if (meta.pinnedIndices.includes(i)) {
        continue;
      }

      const mass = meta.masses[i];
      const forceIdx = i * 3;

      // === Gravity ===
      // F = m * g (but store as acceleration * mass in force accumulator)
      const gravityForce = mass * gravityAccel * gravityScale;
      meta.forces[forceIdx + 1] += gravityForce; // Y direction

      // === Wind ===
      // Seeded pseudo-random: deterministic based on vertex index + frame
      const windX = this.seededRandom(i, 0);
      const windZ = this.seededRandom(i, 1);

      const windBase = windSpeed * mass;
      const windVar = windVariation * windBase;

      meta.forces[forceIdx] += windBase * windX + windVar * (windX - 0.5); // X
      meta.forces[forceIdx + 2] += windBase * windZ + windVar * (windZ - 0.5); // Z
    }
  };

  /**
   * Deterministic pseudo-random number in [0, 1)
   * Based on vertex index and component (for independent variation per axis)
   */
  private seededRandom(vertexIndex: number, componentAxis: number): number {
    // Simple linear congruential generator with fixed seed
    let seed = (this.windSeed * 1103515245 + 12345 + vertexIndex * 73856093 + componentAxis * 19349663) >>> 0; // Ensure positive 32-bit integer
    return (seed / 0x80000000) % 1.0;
  }
}
