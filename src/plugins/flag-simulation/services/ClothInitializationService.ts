import { ClothConstraintGraph } from "./ClothConstraintGraph";
import { ColorAssignmentService } from "./ColorAssignmentService";

/**
 * ClothInitializationService
 * Encapsulates all cloth geometry and physics initialization logic.
 * Follows single responsibility principle: dedicated to building cloth metadata.
 *
 * Responsibilities:
 * - Extract parameters from plugin config
 * - Generate vertex positions for side-attached flag
 * - Initialize typed arrays (positions, velocities, masses, forces)
 * - Determine pinned vertices (left edge attachment)
 * - Generate constraints and colors
 * - Build complete cloth metadata object
 */
export class ClothInitializationService {
  private static readonly POLE_RADIUS = 0.1;

  /**
   * Initialize cloth metadata from plugin parameters.
   * Returns complete metadata object ready for physics simulation.
   */
  static initializeClothMetadata(paramValues: any): any {
    // Extract geometry parameters
    const segmentsX = paramValues.segmentsX ?? 10;
    const segmentsY = paramValues.segmentsY ?? 6;
    const clothWidth = paramValues.width ?? 5;
    const clothHeight = paramValues.height ?? 3;
    const vertexMass = paramValues.mass ?? 0.1;

    // Extract physics parameters
    const damping = paramValues.damping ?? 0.02;
    const gravityScale = paramValues.gravityScale ?? 1;
    const integrator = paramValues.integrator ?? "semi-implicit";

    // Extract constraint parameters
    const stiffnessStructural = paramValues.stiffnessStructural ?? 800;
    const stiffnessShear = paramValues.stiffnessShear ?? 600;
    const stiffnessBend = paramValues.stiffnessBend ?? 300;
    const constraintIterations = paramValues.iterations ?? 8;

    // Extract wind parameters
    const windSpeed = paramValues.windSpeed ?? 5;
    const windVariation = paramValues.windVariation ?? 0.3;

    // Extract visualization parameters
    const stripeMode = paramValues.stripeMode ?? "horizontal";

    // Initialize geometry
    const vertexCount = (segmentsX + 1) * (segmentsY + 1);
    const positions = new Float32Array(vertexCount * 3);
    const velocities = new Float32Array(vertexCount * 3);
    const masses = new Float32Array(vertexCount);
    const forces = new Float32Array(vertexCount * 3);

    // Generate vertex grid: flag attached to side of pole
    this.generateVertexGrid(positions, masses, segmentsX, segmentsY, clothWidth, clothHeight, vertexMass);

    // Determine which vertices are pinned (attached to pole)
    const pinnedIndices = this.generatePinnedIndices(segmentsX, segmentsY);

    // Generate constraint structure
    const { structuralConstraints, shearConstraints, bendConstraints } = ClothConstraintGraph.generate(segmentsX, segmentsY, clothWidth, clothHeight);

    // Generate per-vertex colors
    const colors = ColorAssignmentService.generateByMode(segmentsX, segmentsY, stripeMode);

    // Build and return metadata
    return {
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
      width: clothWidth,
      height: clothHeight,
      damping,
      gravityScale,
      integrator,
      stiffnessStructural,
      stiffnessShear,
      stiffnessBend,
      constraintIterations,
      stripeMode,
      windSpeed,
      windVariation,
    };
  }

  /**
   * Generate vertex grid for flag attached to side of pole.
   * Flag extends rightward from pole (x >= 0).
   * Top edge is at y = clothHeight, bottom at y = 0.
   * Left edge (attached to pole) is at x = poleRadius.
   */
  private static generateVertexGrid(positions: Float32Array, masses: Float32Array, segmentsX: number, segmentsY: number, clothWidth: number, clothHeight: number, vertexMass: number): void {
    const cellWidth = clothWidth / segmentsX;
    const cellHeight = clothHeight / segmentsY;

    for (let y = 0; y <= segmentsY; y++) {
      for (let x = 0; x <= segmentsX; x++) {
        const idx = y * (segmentsX + 1) + x;
        const idxXYZ = idx * 3;

        // X: flag extends right from pole
        // Left edge at poleRadius, extends by clothWidth
        positions[idxXYZ] = this.POLE_RADIUS + x * cellWidth - clothWidth / 2;

        // Y: flag hangs down from top
        // Top row (y=0) at clothHeight, bottom row (y=segmentsY) at y=0
        positions[idxXYZ + 1] = clothHeight - y * cellHeight;

        // Z: in same plane as pole (z=0)
        positions[idxXYZ + 2] = 0;

        // All vertices have same mass
        masses[idx] = vertexMass;
      }
    }
  }

  /**
   * Generate pinned vertex indices.
   * For a side-attached flag, only the left edge is pinned (attachment line).
   * Left edge = x grid index 0 at each y level.
   */
  private static generatePinnedIndices(segmentsX: number, segmentsY: number): number[] {
    const pinnedIndices: number[] = [];
    for (let y = 0; y <= segmentsY; y++) {
      // Leftmost vertex at each y: index = y * (segmentsX + 1) + 0
      pinnedIndices.push(y * (segmentsX + 1));
    }
    return pinnedIndices;
  }
}
