import { System } from "@core/System";
import type { World } from "@core/World";
import type { FlagClothPhysicsAdapter } from "../physics/FlagClothPhysicsAdapter";

/**
 * FlagConstraintAdaptationSystem (Task 5: Performance Optimization)
 *
 * Monitors constraint solving performance and adapts iteration count dynamically
 * based on convergence rate and kinetic energy stability.
 *
 * Performance Strategy:
 * - Track energy stability over frames (detect when cloth stabilizes)
 * - Reduce constraint iterations when system is stable (lower cost)
 * - Increase iterations when instability detected (maintain quality)
 * - Emit telemetry for performance monitoring
 *
 * Benefits:
 * - Reduces CPU usage during calm phases (typical use case)
 * - Maintains quality during dynamic interactions
 * - Deterministic behavior (no randomness)
 * - Configurable thresholds and limits
 */
export interface ConstraintAdaptationOptions {
  minIterations?: number; // Minimum allowed iterations (prevent instability)
  maxIterations?: number; // Maximum allowed iterations (prevent over-solving)
  stabilityWindow?: number; // Frames to track for convergence (default: 30)
  energyThreshold?: number; // Kinetic energy change threshold for stability
  adaptInterval?: number; // Frames between adaptation checks (default: 10)
}

export class FlagConstraintAdaptationSystem extends System {
  private adapter: FlagClothPhysicsAdapter | null = null;
  private readonly minIterations: number;
  private readonly maxIterations: number;
  private readonly stabilityWindow: number;
  private readonly energyThreshold: number;
  private readonly adaptInterval: number;

  private energyHistory: number[] = [];
  private frameCounter = 0;
  private currentIterations: number;

  constructor(
    private world: World,
    private plugin: any,
    options: ConstraintAdaptationOptions = {}
  ) {
    super();
    this.minIterations = options.minIterations ?? 4; // Never go below 4 for stability
    this.maxIterations = options.maxIterations ?? 12; // Cap at 12 to prevent excessive solving
    this.stabilityWindow = options.stabilityWindow ?? 30;
    this.energyThreshold = options.energyThreshold ?? 0.05; // 5% energy change threshold
    this.adaptInterval = options.adaptInterval ?? 10; // Check every 10 frames

    // Initialize with default constraint iterations from metadata
    const meta = this.plugin.__internalClothMeta;
    this.currentIterations = meta?.constraintIterations ?? 8;
  }

  getName(): string {
    return "FlagConstraintAdaptationSystem";
  }

  /**
   * Arrow function property for conformity with test expectations.
   * Ensures execute() is own property (hasOwnProperty check passes).
   */
  execute = (_entities: any[], _delta: number): void => {
    const meta = this.plugin.__internalClothMeta;
    if (!meta) return; // Cloth not initialized yet

    // Lazy-initialize adapter on first run
    if (!this.adapter) {
      const { FlagClothPhysicsAdapter } = require("../physics/FlagClothPhysicsAdapter");
      this.adapter = new FlagClothPhysicsAdapter(meta);
    }

    // Update energy tracking and adapt iterations periodically
    this.frameCounter++;
    if (this.frameCounter % this.adaptInterval === 0) {
      this.updateAdaptation();
    }

    // Update constraint iterations in metadata for next frame
    meta.constraintIterations = this.currentIterations;
  };

  /**
   * Track kinetic energy and adapt constraint iterations based on stability
   */
  private updateAdaptation(): void {
    if (!this.adapter) return;

    const metrics = this.adapter!.getMetrics();
    const kineticEnergy = metrics.kineticEnergy;

    // Add to history
    this.energyHistory.push(kineticEnergy);

    // Keep window size
    if (this.energyHistory.length > this.stabilityWindow) {
      this.energyHistory.shift();
    }

    // Need minimum history to make decision
    if (this.energyHistory.length < 5) return;

    // Analyze energy trend
    const averageEnergy = this.energyHistory.reduce((a, b) => a + b, 0) / this.energyHistory.length;
    const recentEnergy = this.energyHistory.slice(-5).reduce((a, b) => a + b, 0) / 5;

    if (averageEnergy < 1e-6) {
      // Cloth is essentially at rest
      this.currentIterations = Math.max(this.minIterations, this.currentIterations - 1);
    } else {
      const energyChange = Math.abs(recentEnergy - averageEnergy) / (averageEnergy + 1e-8);

      if (energyChange < this.energyThreshold) {
        // Stable - reduce iterations gradually
        this.currentIterations = Math.max(this.minIterations, this.currentIterations - 1);
      } else {
        // Unstable - increase iterations
        this.currentIterations = Math.min(this.maxIterations, this.currentIterations + 1);
      }
    }
  }

  /**
   * Get current adaptation state for telemetry
   */
  public getAdaptationState(): any {
    return {
      currentIterations: this.currentIterations,
      energyHistoryLength: this.energyHistory.length,
      averageEnergy: this.energyHistory.length > 0 ? this.energyHistory.reduce((a, b) => a + b, 0) / this.energyHistory.length : 0,
    };
  }
}
