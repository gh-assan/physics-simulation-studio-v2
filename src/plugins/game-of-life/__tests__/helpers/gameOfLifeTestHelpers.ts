import { Entity } from "@core/Entity";
import type { World } from "@core/World";
import { GameOfLifeGrid } from "../../components/GameOfLifeGrid";
import { GameOfLifeRuntime } from "../../components/GameOfLifeRuntime";

export type GridStrings = string[];

export function gridFromStrings(rows: GridStrings): boolean[][] {
  return rows.map((r) => Array.from(r).map((ch) => ch === "#"));
}

export function gridToStrings(grid: boolean[][]): GridStrings {
  return grid.map((row) => row.map((v) => (v ? "#" : ".")).join(""));
}

export function addGameOfLifeEntity(
  world: World,
  cells: boolean[][],
  runtimeOptions?: { paused?: boolean; tickHz?: number }
): {
  entity: Entity;
  grid: GameOfLifeGrid;
  runtime: GameOfLifeRuntime;
} {
  const grid = new GameOfLifeGrid(cells);
  const runtime = new GameOfLifeRuntime(runtimeOptions);

  const entity = new Entity();
  entity.addComponent(grid);
  entity.addComponent(runtime);
  world.addEntity(entity);

  return { entity, grid, runtime };
}
