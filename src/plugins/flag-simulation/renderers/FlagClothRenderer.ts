import type { World } from "@core/World";
import type { RenderingContext } from "@rendering/RenderingContext";
import { BufferAttribute, BufferGeometry, Mesh, MeshPhongMaterial } from "@rendering/three";

/**
 * FlagClothRenderer
 * Renders cloth as THREE.js BufferGeometry with per-vertex coloring
 *
 * Creates:
 * - BufferGeometry with position and color attributes
 * - MeshPhongMaterial with vertex colors
 * - Mesh added to scene
 *
 * Updates handled by FlagRendererUpdateSystem
 */
export class FlagClothRenderer {
  geometry!: BufferGeometry;
  material!: MeshPhongMaterial;
  mesh!: Mesh;
  private plugin: any;

  constructor(
    private ctx: RenderingContext,
    private world: World,
    plugin: any
  ) {
    this.plugin = plugin;
    this.initializeGeometry();
  }

  private initializeGeometry(): void {
    const meta = this.plugin.__internalClothMeta;
    if (!meta) return;

    // Create geometry using RenderingContext as boundary (imports from @rendering/three)
    this.geometry = new BufferGeometry();

    // Positions attribute (3 floats per vertex)
    const positionsArray = new Float32Array(meta.positions);
    const posAttr = new BufferAttribute(positionsArray, 3);
    posAttr.needsUpdate = true;
    this.geometry.setAttribute("position", posAttr);

    // Colors attribute (3 floats per vertex: R, G, B in range [0, 1])
    const colorsArray = new Float32Array(meta.colors.length);
    for (let i = 0; i < meta.colors.length; i++) {
      // meta.colors is stored as [r, g, b, r, g, b...] in 0-255 range
      colorsArray[i] = meta.colors[i] / 255;
    }
    const colorAttr = new BufferAttribute(colorsArray, 3);
    colorAttr.needsUpdate = true;
    this.geometry.setAttribute("color", colorAttr);

    // Indices for triangles (cloth grid: 10x6 = 60 vertices)
    // Build triangle indices for grid mesh
    const indices: number[] = [];
    const width = 11; // 10 segments = 11 vertices wide
    const height = 7; // 6 segments = 7 vertices tall

    for (let y = 0; y < height - 1; y++) {
      for (let x = 0; x < width - 1; x++) {
        const a = y * width + x;
        const b = y * width + (x + 1);
        const c = (y + 1) * width + x;
        const d = (y + 1) * width + (x + 1);

        // Two triangles per grid cell
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }

    this.geometry.setIndex(new BufferAttribute(new Uint32Array(indices), 1));

    // Material with vertex colors (DoubleSide = 2)
    this.material = new MeshPhongMaterial({
      vertexColors: true,
      side: 2,
      wireframe: false,
    });

    // Create mesh
    this.mesh = new Mesh(this.geometry, this.material);
    this.ctx.scene.add(this.mesh);
  }

  update(_scene: any, _delta: number): void {
    // Update handled by FlagRendererUpdateSystem
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    if (this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
    }
  }

  getName(): string {
    return "FlagClothRenderer";
  }
}
