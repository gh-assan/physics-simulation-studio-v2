import type { Entity } from "@core/Entity";
import { BaseRenderer } from "@core/plugin-helpers/renderers";
import { Mesh, PlaneGeometry } from "@rendering/three";
import { WaveField } from "../components/WaveField";
import { WaveGrid } from "../components/WaveGrid";

export class WavesSurfaceRenderer extends BaseRenderer {
  protected shouldRenderEntity(entity: Entity): boolean {
    return entity.hasComponent(WaveGrid as any) && entity.hasComponent(WaveField as any);
  }

  protected createMeshForEntity(entity: Entity): Mesh {
    const grid = entity.getComponent(WaveGrid as any) as WaveGrid;

    const widthSegments = Math.max(1, grid.width - 1);
    const heightSegments = Math.max(1, grid.height - 1);

    // PlaneGeometry is not currently provided by geometry.acquire(), so we create it directly.
    const geometry = new PlaneGeometry(grid.width * grid.spacing, grid.height * grid.spacing, widthSegments, heightSegments);
    geometry.rotateX(-Math.PI / 2);

    const materialPolicy = this.getMaterialPolicyName();
    const surfaceMaterial = this.ctx.materials.create({ kind: "lambert" }, { entityId: entity.id, policyName: materialPolicy });

    const mesh = new Mesh(geometry as any, surfaceMaterial as any);
    this.enableShadows(mesh);

    return mesh;
  }

  protected updateMesh(entity: Entity, mesh: Mesh): void {
    const field = entity.getComponent(WaveField as any) as WaveField;

    const geometry = mesh.geometry as any;
    const posAttr = geometry?.attributes?.position;
    const arr: Float32Array | undefined = posAttr?.array;
    if (!arr) return;

    // PlaneGeometry has vertices in row-major order with (widthSegments+1) * (heightSegments+1) entries.
    // Our field is width*height.
    const count = Math.min(field.u.length, Math.floor(arr.length / 3));
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 2] = field.u[i];
    }

    posAttr.needsUpdate = true;

    // Normals help lighting read the surface; ok for modest grids.
    if (typeof geometry.computeVertexNormals === "function") {
      geometry.computeVertexNormals();
      if (geometry.attributes?.normal) geometry.attributes.normal.needsUpdate = true;
    }

    // Keep centered to match other grid-ish sims.
    mesh.position.set(0, 0, 0);
  }

  private enableShadows(mesh: Mesh): void {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }

  private getMaterialPolicyName(): string {
    return "default";
  }
}

export default WavesSurfaceRenderer;
