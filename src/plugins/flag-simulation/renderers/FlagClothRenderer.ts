import type { World } from "@core/World";
import type { RenderingContext } from "@rendering/RenderingContext";
import { BufferAttribute, BufferGeometry, CylinderGeometry, Mesh, MeshPhongMaterial, MeshStandardMaterial } from "@rendering/three";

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
  private pole!: Mesh;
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
    if (!meta) {
      this.plugin?.logger?.error?.("FlagClothRenderer: no cloth metadata available");
      return;
    }

    // Debug info switched to logger to comply with logging standards
    this.plugin?.logger?.info?.("FlagClothRenderer: initializing geometry", {
      vertexCount: meta.vertexCount,
      segmentsX: meta.segmentsX,
      segmentsY: meta.segmentsY,
    });

    // Create geometry using RenderingContext as boundary (imports from @rendering/three)
    this.geometry = new BufferGeometry();
    // Positions attribute (3 floats per vertex)
    // IMPORTANT: Use meta.positions directly (don't create a copy)
    // The physics system updates this array in-place each frame
    const posAttr = new BufferAttribute(meta.positions, 3);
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

    // Indices for triangles
    // Build triangle indices for grid mesh based on actual cloth dimensions
    const indices: number[] = [];
    const width = meta.segmentsX + 1;

    for (let y = 0; y < meta.segmentsY; y++) {
      for (let x = 0; x < meta.segmentsX; x++) {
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

    // Compute vertex normals so lighting shows cloth (otherwise mesh can appear flat/black)
    try {
      this.geometry.computeVertexNormals();
      this.plugin?.logger?.info?.("FlagClothRenderer: vertex normals computed");
    } catch (e) {
      this.plugin?.logger?.warn?.("FlagClothRenderer: failed computing normals", e);
    }

    // Material: MeshPhongMaterial with vertex colors
    // Using emissive color to ensure visibility even without bright lighting
    this.material = new MeshPhongMaterial({
      vertexColors: true,
      side: 2 as any, // DoubleSide
      wireframe: false,
      emissive: 0x333333, // Slight emissive to ensure visibility
    });
    this.plugin?.logger?.info?.("FlagClothRenderer: material created (vertex colors, DoubleSide, emissive)");

    // Create mesh
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.visible = true; // Ensure mesh is visible

    // Debug: compute bounds to verify mesh geometry is reasonable
    this.geometry.computeBoundingBox();
    const bbox = this.geometry.boundingBox;
    this.plugin?.logger?.info?.("FlagClothRenderer: mesh bounds", {
      minX: bbox?.min.x,
      maxX: bbox?.max.x,
      minY: bbox?.min.y,
      maxY: bbox?.max.y,
      minZ: bbox?.min.z,
      maxZ: bbox?.max.z,
    });

    this.plugin?.logger?.info?.("FlagClothRenderer: mesh created", {
      type: this.mesh.type,
      geometryVertexCount: this.geometry.getAttribute("position")?.count,
    });

    this.ctx.scene.add(this.mesh);
    this.plugin?.logger?.info?.("FlagClothRenderer: mesh added to scene", {
      childrenCount: this.ctx.scene.children?.length,
      parentType: this.mesh.parent?.type,
    });

    // Create vertical pole for flag
    this.createPole(meta);
  }

  private createPole(meta: any): void {
    try {
      // Pole dimensions: thin vertical cylinder
      const poleRadius = 0.1;
      const poleHeight = meta.height + 0.5; // slightly taller than cloth for visual clarity
      const poleGeometry = new CylinderGeometry(poleRadius, poleRadius, poleHeight, 16);
      const poleMaterial = new MeshPhongMaterial({
        color: 0x8b7355, // brown wood color
        emissive: 0x4a4a4a, // Slight emissive for visibility
      });
      this.pole = new Mesh(poleGeometry, poleMaterial);
      this.pole.visible = true; // Ensure pole is visible

      // Position pole: centered at x=0, z=0 (same as flag)
      // Top of pole reaches y=meta.height (where flag is pinned)
      // For a cylinder, position.y is the center, so: center = meta.height - poleHeight/2
      this.pole.position.set(0, meta.height - poleHeight / 2, 0);
      this.ctx.scene.add(this.pole);
      this.plugin?.logger?.info?.("FlagClothRenderer: vertical pole created and added to scene", {
        height: poleHeight,
        radius: poleRadius,
        poleTopY: meta.height,
        position: `${this.pole.position.x}, ${this.pole.position.y}, ${this.pole.position.z}`,
      });
    } catch (e) {
      this.plugin?.logger?.warn?.("FlagClothRenderer: failed to create pole", e);
    }
  }

  update(_scene: any, _delta: number): void {
    // Update handled by FlagRendererUpdateSystem
  }

  /**
   * Clear called when plugin deactivated during switching.
   * Hides mesh but doesn't destroy - we'll show it again on reactivation.
   */
  clear(): void {
    if (this.mesh) {
      this.mesh.visible = false;
      this.plugin?.logger?.info?.("FlagClothRenderer: clear() called - hiding mesh");
    }
    if (this.pole) {
      this.pole.visible = false;
      this.plugin?.logger?.info?.("FlagClothRenderer: clear() called - hiding pole");
    }
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    if (this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
    }
    if (this.pole) {
      (this.pole.geometry as any).dispose();
      (this.pole.material as any).dispose();
      if (this.pole.parent) {
        this.pole.parent.remove(this.pole);
      }
    }
  }

  getName(): string {
    return "FlagClothRenderer";
  }
}
