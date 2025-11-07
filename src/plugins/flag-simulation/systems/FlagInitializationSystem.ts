import { System } from "@core/System";
import type { World } from "@core/World";
import { FlagClothRenderer } from "../renderers/FlagClothRenderer";
import { ClothConstraintGraph } from "../services/ClothConstraintGraph";
import { ColorAssignmentService } from "../services/ColorAssignmentService";

/**
 * FlagInitializationSystem
 * Runs once per plugin setup to initialize cloth metadata.
 * Populates:
 * - Vertex count, positions, velocities, masses, pinned indices
 * - Constraint arrays (structural, shear, bend)
 * - Color buffer
 * - Renderer (FlagClothRenderer)
 *
 * Stores metadata in plugin.__internalClothMeta for access by other systems + tests.
 */

export interface ClothMetadata {
  segmentsX: number;
  segmentsY: number;
  vertexCount: number;
  positions: Float32Array; // 3 * vertexCount
  velocities: Float32Array; // 3 * vertexCount
  masses: Float32Array; // 1 * vertexCount
  forces: Float32Array; // 3 * vertexCount (accumulator)
  pinnedIndices: number[]; // top row vertices
  structuralConstraints: Array<{ v1: number; v2: number; restLength: number }>;
  shearConstraints: Array<{ v1: number; v2: number; restLength: number }>;
  bendConstraints: Array<{ v1: number; v2: number; restLength: number }>;
  colors: Float32Array; // 3 * vertexCount
}

export class FlagInitializationSystem extends System {
  private initialized = false;

  constructor(
    private world: World,
    private plugin: any
  ) {
    super();
  }

  getName(): string {
    return "FlagInitializationSystem";
  }

  /**
   * Arrow function property for conformity with test expectations.
   * Ensures execute() is own property (hasOwnProperty check passes).
   */
  execute = (_entities: any[], _delta: number): void => {
    if (this.initialized) return; // run only once
    this.initialized = true;

    // Extract parameters from plugin or use defaults
    const segmentsX = 10; // TODO: read from parameter schema
    const segmentsY = 6;
    const clothWidth = 5;
    const clothHeight = 3;
    const vertexMass = 0.1;

    // Compute vertex count
    const vertexCount = (segmentsX + 1) * (segmentsY + 1);

    // Initialize typed arrays
    const positions = new Float32Array(vertexCount * 3);
    const velocities = new Float32Array(vertexCount * 3);
    const masses = new Float32Array(vertexCount);
    const forces = new Float32Array(vertexCount * 3);

    // Generate grid positions
    const cellWidth = clothWidth / segmentsX;
    const cellHeight = clothHeight / segmentsY;
    for (let y = 0; y <= segmentsY; y++) {
      for (let x = 0; x <= segmentsX; x++) {
        const idx = y * (segmentsX + 1) + x;
        positions[idx * 3] = x * cellWidth - clothWidth / 2; // centered in x
        positions[idx * 3 + 1] = -y * cellHeight; // drops downward
        positions[idx * 3 + 2] = 0;
        masses[idx] = vertexMass;
      }
    }

    // Pinned indices: top row (y = 0, but higher y values in grid)
    // Top row vertices: indices where idx = 0*(segmentsX+1)+x to (segmentsX)
    const pinnedIndices: number[] = [];
    for (let x = 0; x <= segmentsX; x++) {
      pinnedIndices.push(x);
    }

    // Generate constraints
    const { structuralConstraints, shearConstraints, bendConstraints } = ClothConstraintGraph.generate(segmentsX, segmentsY, clothWidth, clothHeight);

    // Generate colors (horizontal stripes by default)
    const colors = ColorAssignmentService.generateHorizontalStripes(segmentsX, segmentsY);

    // Populate plugin metadata
    const meta: ClothMetadata = {
      segmentsX,
      segmentsY,
      vertexCount,
      positions,
      velocities,
      masses,
      forces,
      pinnedIndices,
      structuralConstraints,
      shearConstraints,
      bendConstraints,
      colors,
    };

    this.plugin.__internalClothMeta = meta;

    // Create renderer if rendering context is available
    if (this.plugin.getRenderingContext) {
      try {
        const ctx = this.plugin.getRenderingContext();
        if (ctx) {
          this.plugin.__renderer = new FlagClothRenderer(ctx, this.world, this.plugin);
        }
      } catch (_e) {
        // Rendering context not available (test environment)
        // Renderer will be created manually by tests
      }
    }
  };
}
