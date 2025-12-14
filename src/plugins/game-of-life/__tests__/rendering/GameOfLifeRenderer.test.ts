import { World } from "@core/World";
import { RenderingContext } from "@rendering/RenderingContext";
import { InstancedMesh } from "@rendering/three";
import { GameOfLifeRenderer } from "../../rendering/GameOfLifeRenderer";
import { addGameOfLifeEntity, gridFromStrings } from "../helpers/gameOfLifeTestHelpers";

describe("GameOfLifeRenderer", () => {
  it("registers an InstancedMesh for the grid entity", () => {
    const logger = {
      setLevel: () => {},
      getLevel: () => "silent" as const,
      debug: () => {},
      info: () => {},
      warn: () => {},
      error: () => {},
    };

    const ctx = new RenderingContext({
      headless: true,
      logger,
    });

    const world = new World();

    const { entity } = addGameOfLifeEntity(world, gridFromStrings([".....", "..#..", "..#..", "..#..", "....."]), {
      paused: true,
      tickHz: 1,
    });

    const renderer = new GameOfLifeRenderer(ctx, world);

    renderer.update(ctx.scene, 0);

    const mesh = ctx.registry.get(entity.id);
    expect(mesh).toBeInstanceOf(InstancedMesh);
    expect((mesh as any).count).toBe(3);
  });
});
