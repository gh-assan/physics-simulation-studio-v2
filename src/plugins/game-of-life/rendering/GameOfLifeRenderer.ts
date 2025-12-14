import type { Entity } from "@core/Entity";
import { BaseRenderer } from "@core/plugin-helpers/renderers";
import type { World } from "@core/World";
import type { RenderingContext } from "@rendering/RenderingContext";
import { InstancedMesh, Mesh, Object3D } from "@rendering/three";
import { GameOfLifeGrid } from "../components/GameOfLifeGrid";

export class GameOfLifeRenderer extends BaseRenderer {
  private dummy = new Object3D();

  constructor(ctx: RenderingContext, world: World) {
    super(ctx, world);
  }

  protected shouldRenderEntity(entity: Entity): boolean {
    return entity.hasComponent(GameOfLifeGrid as any);
  }

  protected createMeshForEntity(entity: Entity): Mesh {
    const grid = entity.getComponent(GameOfLifeGrid as any) as GameOfLifeGrid;

    const capacity = Math.max(1, grid.width * grid.height);

    const geometry = this.ctx.geometry.acquire("box", { width: 1, height: 1, depth: 1 });
    const material = this.ctx.materials.create({ kind: "lambert" }, { entityId: entity.id, policyName: "default" });

    const mesh = new InstancedMesh(geometry, material as any, capacity);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    // Render nothing until first updateMesh call populates instances.
    (mesh as any).count = 0;

    return mesh as unknown as Mesh;
  }

  protected updateMesh(entity: Entity, mesh: Mesh): void {
    const grid = entity.getComponent(GameOfLifeGrid as any) as GameOfLifeGrid;
    const instanced = mesh as unknown as InstancedMesh;

    const width = grid.width;
    const height = grid.height;

    const offsetX = -(width - 1) / 2;
    const offsetZ = -(height - 1) / 2;

    let index = 0;

    // Flat iterate row-major, write only alive cells into [0..index)
    for (let y = 0; y < height; y++) {
      const row = grid.cells[y] ?? [];
      for (let x = 0; x < width; x++) {
        if (!row[x]) continue;

        this.dummy.position.set(offsetX + x, 0, offsetZ + y);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(0.9, 0.9, 0.9);
        this.dummy.updateMatrix();

        instanced.setMatrixAt(index, this.dummy.matrix);
        index++;
      }
    }

    (instanced as any).count = index;
    instanced.instanceMatrix.needsUpdate = true;
  }
}
