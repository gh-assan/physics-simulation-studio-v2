import type { Entity } from "@core/Entity";
import { System } from "@core/System";
import type { World } from "@core/World";
import { GameOfLifeGrid } from "../components/GameOfLifeGrid";
import { GameOfLifeRuntime } from "../components/GameOfLifeRuntime";
import { nextGeneration } from "../rules/GameOfLifeRules";

export class GameOfLifeTickSystem extends System {
  constructor(private world: World) {
    super();
  }

  public execute = (entities: Entity[], deltaMs: number): void => {
    // Use the provided list for determinism and testability.
    for (const entity of entities) {
      const grid = entity.getComponent(GameOfLifeGrid as any) as GameOfLifeGrid | undefined;
      const runtime = entity.getComponent(GameOfLifeRuntime as any) as GameOfLifeRuntime | undefined;
      if (!grid || !runtime) continue;

      if (runtime.paused) continue;

      const tickHz = Number(runtime.tickHz);
      if (!Number.isFinite(tickHz) || tickHz <= 0) continue;

      runtime.accumulatorMs += Number(deltaMs) || 0;
      const intervalMs = 1000 / tickHz;

      while (runtime.accumulatorMs >= intervalMs) {
        grid.cells = nextGeneration(grid.cells);
        runtime.accumulatorMs -= intervalMs;
      }
    }
  };
}
