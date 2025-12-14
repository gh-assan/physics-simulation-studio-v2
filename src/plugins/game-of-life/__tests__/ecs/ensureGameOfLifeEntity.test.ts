import { World } from "@core/World";
import { GameOfLifeGrid } from "../../components/GameOfLifeGrid";
import { GameOfLifeRuntime } from "../../components/GameOfLifeRuntime";
import { ensureGameOfLifeEntity } from "../../services/ensureGameOfLifeEntity";

describe("ensureGameOfLifeEntity", () => {
  it("creates a new grid entity when missing", () => {
    const world = new World();

    ensureGameOfLifeEntity(world, { width: 3, height: 2 });

    const entities = world.getEntities();
    expect(entities).toHaveLength(1);

    const e = entities[0];
    expect(e.getComponent(GameOfLifeGrid as any)).toBeInstanceOf(GameOfLifeGrid);
    expect(e.getComponent(GameOfLifeRuntime as any)).toBeInstanceOf(GameOfLifeRuntime);

    const grid = e.getComponent(GameOfLifeGrid as any) as GameOfLifeGrid;
    expect(grid.width).toBe(3);
    expect(grid.height).toBe(2);
  });

  it("does not create a duplicate entity if one already exists", () => {
    const world = new World();

    ensureGameOfLifeEntity(world, { width: 3, height: 2 });
    ensureGameOfLifeEntity(world, { width: 10, height: 10 });

    expect(world.getEntities()).toHaveLength(1);
  });
});
