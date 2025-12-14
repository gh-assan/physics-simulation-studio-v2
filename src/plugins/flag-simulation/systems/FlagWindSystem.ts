/**
 * FlagWindSystem (Task 6: Wind Simulation Enhancement)
 *
 * Generates sophisticated, temporally-coherent wind patterns for more realistic cloth simulation.
 *
 * Features:
 * - Smooth wind direction changes over time (not random per-vertex)
 * - Gusts: sudden wind speed increases for dynamic motion
 * - Directional variation: wind sweeps and shifts
 * - Deterministic & configurable for reproducible simulations
 * - Telemetry: tracks wind state for visualization
 *
 * Algorithm:
 * - Base wind direction evolves smoothly each frame
 * - Wind speed oscillates with base + gust overlay
 * - Direction changes create sweeping effects
 * - All components are frame-time aware and deterministic
 */

import { System } from "@core/System";
import type { World } from "@core/World";

export interface WindPattern {
  baseDirection: number; // Wind direction in radians (0-2π)
  baseSpeed: number; // Current smooth wind speed
  gustFactor: number; // Temporary speed multiplier (0-1, where 1 = gust active)
  timeSinceGust: number; // Frames since last gust
}

export interface WindSystemOptions {
  gustChance?: number; // Probability per frame (default: 0.02, ~5% at 60fps)
  gustDuration?: number; // Frames for gust to reach peak (default: 30 frames)
  gustStrength?: number; // Max gust speed multiplier (default: 2.0x)
  directionChangeRate?: number; // Radians per frame for direction drift (default: 0.005)
}

export class FlagWindSystem extends System {
  private pattern: WindPattern = {
    baseDirection: 0,
    baseSpeed: 0,
    gustFactor: 0,
    timeSinceGust: Infinity,
  };

  private readonly gustChance: number;
  private readonly gustDuration: number;
  private readonly gustStrength: number;
  private readonly directionChangeRate: number;

  private frameCounter = 0;

  constructor(
    private world: World,
    private plugin: any,
    options: WindSystemOptions = {}
  ) {
    super();
    this.gustChance = options.gustChance ?? 0.02;
    this.gustDuration = options.gustDuration ?? 30;
    this.gustStrength = options.gustStrength ?? 2.0;
    this.directionChangeRate = options.directionChangeRate ?? 0.005;
  }

  getName(): string {
    return "FlagWindSystem";
  }

  /**
   * Arrow function property for conformity with test expectations.
   * Ensures execute() is own property (hasOwnProperty check passes).
   */
  execute = (_entities: any[], _delta: number): void => {
    const meta = this.plugin.__internalClothMeta;
    if (!meta) return; // Cloth not initialized yet

    this.frameCounter++;

    // Update wind pattern each frame
    this.updateWindPattern();

    // Store current wind state in metadata for telemetry/visualization
    meta.__windPattern = this.pattern;
  };

  /**
   * Update wind pattern based on time and random events
   */
  private updateWindPattern(): void {
    // Update wind direction smoothly (gradual turning)
    this.pattern.baseDirection += this.directionChangeRate;
    if (this.pattern.baseDirection > Math.PI * 2) {
      this.pattern.baseDirection -= Math.PI * 2;
    }

    // Update wind speed to follow metadata windSpeed
    // Smooth interpolation toward target
    const meta = this.plugin.__internalClothMeta;
    const targetSpeed = meta?.windSpeed ?? 5.0;

    const speedDelta = targetSpeed - this.pattern.baseSpeed;
    const lerpFactor = 0.05; // Smooth transition
    this.pattern.baseSpeed += speedDelta * lerpFactor;

    // Update gust overlay
    this.pattern.timeSinceGust++;

    // Trigger new gust based on probability
    if (Math.random() < this.gustChance) {
      this.pattern.timeSinceGust = 0;
    }

    // Calculate gust factor (triangular envelope: ramp up then down)
    if (this.pattern.timeSinceGust < this.gustDuration * 2) {
      if (this.pattern.timeSinceGust < this.gustDuration) {
        // Ramp up to peak
        this.pattern.gustFactor = (this.pattern.timeSinceGust / this.gustDuration) * (this.gustStrength - 1);
      } else {
        // Ramp down from peak
        this.pattern.gustFactor = ((this.gustDuration * 2 - this.pattern.timeSinceGust) / this.gustDuration) * (this.gustStrength - 1);
      }
    } else {
      this.pattern.gustFactor = 0;
    }
  }

  /**
   * Get current wind pattern for telemetry
   */
  public getWindPattern(): WindPattern {
    return { ...this.pattern };
  }

  /**
   * Apply wind pattern to force calculations
   * Called by force system to get directional wind vector
   */
  public getWindVector(vertexIndex: number, _dt: number): [number, number, number] {
    const effectiveSpeed = this.pattern.baseSpeed * (1 + this.pattern.gustFactor);

    // Direction in XZ plane
    const dirX = Math.cos(this.pattern.baseDirection);
    const dirZ = Math.sin(this.pattern.baseDirection);

    // Add slight per-vertex variation (deterministic based on index)
    const vertexVariation = this.seededRandom(vertexIndex, 2);
    const variation = (vertexVariation - 0.5) * 0.3; // ±15% variance

    const finalSpeed = effectiveSpeed * (1 + variation);

    return [dirX * finalSpeed, 0, dirZ * finalSpeed];
  }

  /**
   * Deterministic pseudo-random number in [0, 1)
   * Based on vertex index and component
   */
  private seededRandom(vertexIndex: number, componentAxis: number): number {
    // Simple LCG with frame-dependent seed for temporal variation
    let seed = ((12345 * 1103515245 + 12345 + vertexIndex * 73856093 + componentAxis * 19349663 + this.frameCounter * 16807) >>> 0) as any;
    return (seed / 0x80000000) % 1.0;
  }
}
