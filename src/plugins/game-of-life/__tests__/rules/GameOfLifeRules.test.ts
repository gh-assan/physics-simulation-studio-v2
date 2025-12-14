import { nextGeneration } from "../../rules/GameOfLifeRules";

type Grid = boolean[][];

function gridFromStrings(rows: string[]): Grid {
  return rows.map((r) => Array.from(r).map((ch) => ch === "#"));
}

function gridToStrings(grid: Grid): string[] {
  return grid.map((row) => row.map((v) => (v ? "#" : ".")).join(""));
}

function step(grid: Grid, n: number): Grid {
  let g = grid;
  for (let i = 0; i < n; i++) g = nextGeneration(g);
  return g;
}

describe("GameOfLifeRules.nextGeneration", () => {
  it("keeps block still-life unchanged", () => {
    const initial = gridFromStrings(["....", ".##.", ".##.", "...."]);

    const after = nextGeneration(initial);

    expect(gridToStrings(after)).toEqual(["....", ".##.", ".##.", "...."]);
  });

  it("toggles blinker oscillator with period 2", () => {
    const initial = gridFromStrings([".....", "..#..", "..#..", "..#..", "....."]);

    const after1 = step(initial, 1);
    expect(gridToStrings(after1)).toEqual([".....", ".....", ".###.", ".....", "....."]);

    const after2 = step(initial, 2);
    expect(gridToStrings(after2)).toEqual([".....", "..#..", "..#..", "..#..", "....."]);
  });

  it("moves a glider diagonally after 4 generations", () => {
    const initial = gridFromStrings(["........", ".#......", "..#.....", "###.....", "........", "........", "........", "........"]);

    const after4 = step(initial, 4);

    // Expected glider translated by (+1,+1) after 4 steps.
    expect(gridToStrings(after4)).toEqual(["........", "........", "..#.....", "...#....", ".###....", "........", "........", "........"]);
  });
});
