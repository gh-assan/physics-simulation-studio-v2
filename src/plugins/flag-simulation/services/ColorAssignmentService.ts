/**
 * ColorAssignmentService
 * Generates deterministic colors for cloth vertices based on grid coordinates.
 * Independent of creation order; same (x, y) always produces same color.
 */

export class ColorAssignmentService {
  // Predefined color palette (RGB as 0xRRGGBB hex or [r, g, b]) - bright colors for visibility
  private static readonly PALETTE = [
    [1.0, 0.0, 0.0], // bright red
    [0.0, 1.0, 0.0], // bright green
    [0.0, 0.0, 1.0], // bright blue
    [1.0, 1.0, 0.0], // bright yellow
    [1.0, 0.0, 1.0], // bright magenta
    [0.0, 1.0, 1.0], // bright cyan
  ];

  private static readonly PRIME1 = 73856093;
  private static readonly PRIME2 = 19349663;

  /**
   * Get color [r, g, b] for grid position (x, y).
   * Uses stable hash function: (x * PRIME1 + y * PRIME2) % palette.length
   */
  static getColor(x: number, y: number): [number, number, number] {
    const hash = (x * this.PRIME1 + y * this.PRIME2) >>> 0; // unsigned int
    const idx = hash % this.PALETTE.length;
    return this.PALETTE[idx] as [number, number, number];
  }

  /**
   * Generate all colors for a cloth grid (for buffer upload).
   * Returns flat Float32Array: [r0, g0, b0, r1, g1, b1, ...]
   */
  static generateColorBuffer(segmentsX: number, segmentsY: number): Float32Array {
    const vertexCount = (segmentsX + 1) * (segmentsY + 1);
    const colors = new Float32Array(vertexCount * 3);

    for (let y = 0; y <= segmentsY; y++) {
      for (let x = 0; x <= segmentsX; x++) {
        const idx = y * (segmentsX + 1) + x;
        const [r, g, b] = this.getColor(x, y);
        colors[idx * 3] = r;
        colors[idx * 3 + 1] = g;
        colors[idx * 3 + 2] = b;
      }
    }

    return colors;
  }

  /**
   * Generate colors with horizontal stripes (deterministic).
   * Each horizontal row (fixed y) gets same color.
   */
  static generateHorizontalStripes(segmentsX: number, segmentsY: number): Float32Array {
    const vertexCount = (segmentsX + 1) * (segmentsY + 1);
    const colors = new Float32Array(vertexCount * 3);

    for (let y = 0; y <= segmentsY; y++) {
      const [r, g, b] = this.getColor(0, y); // use y-based hash
      for (let x = 0; x <= segmentsX; x++) {
        const idx = y * (segmentsX + 1) + x;
        colors[idx * 3] = r;
        colors[idx * 3 + 1] = g;
        colors[idx * 3 + 2] = b;
      }
    }

    return colors;
  }

  /**
   * Generate vertical stripes (deterministic).
   * Each vertical column (fixed x) gets same color.
   */
  static generateVerticalStripes(segmentsX: number, segmentsY: number): Float32Array {
    const vertexCount = (segmentsX + 1) * (segmentsY + 1);
    const colors = new Float32Array(vertexCount * 3);

    for (let y = 0; y <= segmentsY; y++) {
      for (let x = 0; x <= segmentsX; x++) {
        const [r, g, b] = this.getColor(x, 0); // use x-based hash
        const idx = y * (segmentsX + 1) + x;
        colors[idx * 3] = r;
        colors[idx * 3 + 1] = g;
        colors[idx * 3 + 2] = b;
      }
    }

    return colors;
  }

  /**
   * Generate gradient colors (deterministic).
   * Color interpolates from top to bottom via y-based hash.
   */
  static generateGradient(segmentsX: number, segmentsY: number): Float32Array {
    const vertexCount = (segmentsX + 1) * (segmentsY + 1);
    const colors = new Float32Array(vertexCount * 3);

    for (let y = 0; y <= segmentsY; y++) {
      const t = segmentsY > 0 ? y / segmentsY : 0; // 0 to 1
      const [r, g, b] = this.getColor(0, y);
      // Lerp towards base color
      const finalR = r * (1 - t) + t * 0.5;
      const finalG = g * (1 - t) + t * 0.5;
      const finalB = b * (1 - t) + t * 0.5;

      for (let x = 0; x <= segmentsX; x++) {
        const idx = y * (segmentsX + 1) + x;
        colors[idx * 3] = finalR;
        colors[idx * 3 + 1] = finalG;
        colors[idx * 3 + 2] = finalB;
      }
    }

    return colors;
  }

  /**
   * Generate colors based on stripe mode parameter.
   * Mode can be: "horizontal", "vertical", or "gradient"
   */
  static generateByMode(segmentsX: number, segmentsY: number, mode: string): Float32Array {
    switch (mode) {
      case "vertical":
        return this.generateVerticalStripes(segmentsX, segmentsY);
      case "gradient":
        return this.generateGradient(segmentsX, segmentsY);
      case "horizontal":
      default:
        return this.generateHorizontalStripes(segmentsX, segmentsY);
    }
  }
}
