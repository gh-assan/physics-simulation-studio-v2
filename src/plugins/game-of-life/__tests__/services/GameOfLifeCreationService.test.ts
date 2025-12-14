import { World } from "@core/World";
import { GameOfLifeGrid } from "../../components/GameOfLifeGrid";
import { GameOfLifeRuntime } from "../../components/GameOfLifeRuntime";
import { GameOfLifeCreationService } from "../../services/GameOfLifeCreationService";

function createHarness(): { world: World; svc: GameOfLifeCreationService } {
  return { world: new World(), svc: new GameOfLifeCreationService() };
}

function countAlive(grid: boolean[][]): number {
  let count = 0;
  for (const row of grid) for (const cell of row) if (cell) count++;
  return count;
}

describe("GameOfLifeCreationService", () => {
  it("supports kind game-of-life", () => {
    const { svc } = createHarness();
    expect(svc.supports("game-of-life")).toBe(true);
    expect(svc.supports("cube")).toBe(false);
  });

  it("createFromUIState creates exactly one simulation entity", () => {
    const { world, svc } = createHarness();

    svc.createFromUIState({ kind: "game-of-life", width: 5, height: 4 }, world);

    expect(world.getEntities()).toHaveLength(1);

    const e = world.getEntities()[0];
    const grid = e.getComponent(GameOfLifeGrid as any) as GameOfLifeGrid;
    const runtime = e.getComponent(GameOfLifeRuntime as any) as GameOfLifeRuntime;

    expect(grid).toBeInstanceOf(GameOfLifeGrid);
    expect(runtime).toBeInstanceOf(GameOfLifeRuntime);
    expect(grid.width).toBe(5);
    expect(grid.height).toBe(4);
  });

  it("createFromUIState replaces existing simulation entity when resize requested", () => {
    const { world, svc } = createHarness();

    svc.createFromUIState({ kind: "game-of-life", width: 5, height: 4 }, world);
    const firstId = world.getEntities()[0].id;

    svc.createFromUIState({ kind: "game-of-life", width: 6, height: 3 }, world);

    expect(world.getEntities()).toHaveLength(1);
    expect(world.getEntities()[0].id).not.toBe(firstId);

    const grid = world.getEntities()[0].getComponent(GameOfLifeGrid as any) as GameOfLifeGrid;
    expect(grid.width).toBe(6);
    expect(grid.height).toBe(3);
  });

  it("ignores createFromUIState calls for other kinds", () => {
    const { world, svc } = createHarness();

    svc.createFromUIState({ kind: "not-mine", width: 10, height: 10 }, world);

    expect(world.getEntities()).toHaveLength(0);
  });

  it("randomize produces deterministic alive count for fixed seed", () => {
    const { world, svc } = createHarness();

    svc.createFromUIState({ kind: "game-of-life", width: 10, height: 10 }, world);
    svc.createFromUIState({ kind: "game-of-life", action: "randomize", seed: 123, fill: 0.5 }, world);

    const e1 = world.getEntities()[0];
    const grid1 = e1.getComponent(GameOfLifeGrid as any) as GameOfLifeGrid;
    const alive1 = countAlive(grid1.cells);

    // Recreate from scratch and randomize again with same seed.
    const world2 = new World();
    svc.createFromUIState({ kind: "game-of-life", width: 10, height: 10 }, world2);
    svc.createFromUIState({ kind: "game-of-life", action: "randomize", seed: 123, fill: 0.5 }, world2);

    const e2 = world2.getEntities()[0];
    const grid2 = e2.getComponent(GameOfLifeGrid as any) as GameOfLifeGrid;
    const alive2 = countAlive(grid2.cells);

    expect(alive1).toBe(alive2);
  });
});
