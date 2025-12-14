import { World } from "@core/World";
import { GameOfLifeTickSystem } from "../../systems/GameOfLifeTickSystem";
import { addGameOfLifeEntity, gridFromStrings, gridToStrings } from "../helpers/gameOfLifeTestHelpers";

describe("GameOfLifeTickSystem", () => {
  it("advances only when enough time accumulates", () => {
    const world = new World();
    const { grid } = addGameOfLifeEntity(world, gridFromStrings([".....", "..#..", "..#..", "..#..", "....."]), {
      paused: false,
      tickHz: 2,
    });

    const system = new GameOfLifeTickSystem(world);

    system.execute(world.getEntities(), 250);
    expect(gridToStrings(grid.cells)).toEqual([".....", "..#..", "..#..", "..#..", "....."]);

    system.execute(world.getEntities(), 250);
    expect(gridToStrings(grid.cells)).toEqual([".....", ".....", ".###.", ".....", "....."]);
  });

  it("does not advance when paused", () => {
    const world = new World();
    const { grid } = addGameOfLifeEntity(world, gridFromStrings([".....", "..#..", "..#..", "..#..", "....."]), {
      paused: true,
      tickHz: 60,
    });

    const system = new GameOfLifeTickSystem(world);

    system.execute(world.getEntities(), 10_000);
    expect(gridToStrings(grid.cells)).toEqual([".....", "..#..", "..#..", "..#..", "....."]);
  });
});
