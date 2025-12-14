export type Grid = boolean[][];

/**
 * Compute next generation for a finite rectangular grid.
 * Cells outside bounds are treated as dead (no wrapping).
 */
export function nextGeneration(current: Grid): Grid {
  const height = current.length;
  if (height === 0) return [];

  const width = current[0]?.length ?? 0;
  if (width === 0) return Array.from({ length: height }, () => []);

  const next: Grid = Array.from({ length: height }, () => Array.from({ length: width }, () => false));

  for (let y = 0; y < height; y++) {
    const row = current[y] ?? [];

    for (let x = 0; x < width; x++) {
      const alive = Boolean(row[x]);
      let neighbors = 0;

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const ny = y + dy;
          const nx = x + dx;
          if (ny < 0 || ny >= height) continue;
          if (nx < 0 || nx >= width) continue;
          if (current[ny]?.[nx]) neighbors++;
        }
      }

      // Conway's rules:
      // - Alive survives with 2 or 3 neighbors
      // - Dead becomes alive with exactly 3 neighbors
      next[y][x] = alive ? neighbors === 2 || neighbors === 3 : neighbors === 3;
    }
  }

  return next;
}
