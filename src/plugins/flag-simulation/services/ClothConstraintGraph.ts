/**
 * ClothConstraintGraph
 * Computes and stores structural, shear, and bend constraints for a cloth grid.
 * Uses grid coordinates (x, y) to compute constraint indices and rest lengths.
 */

export interface ClothConstraint {
  v1: number; // vertex index 1
  v2: number; // vertex index 2
  restLength: number;
}

export interface ClothConstraintGraphOutput {
  structuralConstraints: ClothConstraint[];
  shearConstraints: ClothConstraint[];
  bendConstraints: ClothConstraint[];
}

export class ClothConstraintGraph {
  /**
   * Generate constraint arrays for a rectangular cloth grid.
   * Grid layout: (segmentsX+1) * (segmentsY+1) vertices
   * Grid indexing: vertex at (x, y) -> index = y * (segmentsX+1) + x
   *
   * Constraints:
   * - Structural: adjacent horizontal/vertical neighbors (1 unit apart)
   * - Shear: diagonal neighbors (sqrt(2) apart)
   * - Bend: 2-step horizontal/vertical (2 units apart)
   */
  static generate(segmentsX: number, segmentsY: number, clothWidth: number, clothHeight: number): ClothConstraintGraphOutput {
    const structural: ClothConstraint[] = [];
    const shear: ClothConstraint[] = [];
    const bend: ClothConstraint[] = [];

    // Pre-compute rest lengths
    const cellWidth = clothWidth / segmentsX;
    const cellHeight = clothHeight / segmentsY;
    const diagonalLength = Math.sqrt(cellWidth * cellWidth + cellHeight * cellHeight);
    const bendHorizontalLength = cellWidth * 2;
    const bendVerticalLength = cellHeight * 2;

    // Helper: convert grid (x, y) to linear vertex index
    const getIndex = (x: number, y: number) => y * (segmentsX + 1) + x;

    // Traverse grid
    for (let y = 0; y <= segmentsY; y++) {
      for (let x = 0; x <= segmentsX; x++) {
        const idx = getIndex(x, y);

        // Structural: horizontal neighbor (only to the right)
        if (x < segmentsX) {
          structural.push({
            v1: idx,
            v2: getIndex(x + 1, y),
            restLength: cellWidth,
          });
        }

        // Structural: vertical neighbor (only downward)
        if (y < segmentsY) {
          structural.push({
            v1: idx,
            v2: getIndex(x, y + 1),
            restLength: cellHeight,
          });
        }

        // Shear: diagonal neighbors (only toward bottom-right to avoid double-counting)
        if (x < segmentsX && y < segmentsY) {
          // Diagonal 1: (x, y) to (x+1, y+1)
          shear.push({
            v1: idx,
            v2: getIndex(x + 1, y + 1),
            restLength: diagonalLength,
          });
          // Diagonal 2: (x+1, y) to (x, y+1)
          shear.push({
            v1: getIndex(x + 1, y),
            v2: getIndex(x, y + 1),
            restLength: diagonalLength,
          });
        }

        // Bend: 2-step horizontal (only to the right)
        if (x < segmentsX - 1) {
          bend.push({
            v1: idx,
            v2: getIndex(x + 2, y),
            restLength: bendHorizontalLength,
          });
        }

        // Bend: 2-step vertical (only downward)
        if (y < segmentsY - 1) {
          bend.push({
            v1: idx,
            v2: getIndex(x, y + 2),
            restLength: bendVerticalLength,
          });
        }
      }
    }

    return {
      structuralConstraints: structural,
      shearConstraints: shear,
      bendConstraints: bend,
    };
  }
}
