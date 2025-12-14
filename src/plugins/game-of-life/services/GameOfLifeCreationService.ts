import { Entity } from "@core/Entity";
import type { World } from "@core/World";
import type { IEntityCreationService } from "@interfaces/IEntityCreationService";
import type { PhysicsCreationParamsBase } from "@interfaces/PhysicsCreationParams";
import { GameOfLifeGrid } from "../components/GameOfLifeGrid";
import { GameOfLifeRuntime } from "../components/GameOfLifeRuntime";
import { createEmptyCells } from "../utils/grid";
import { mulberry32 } from "../utils/random";

function clamp01(value: unknown, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

function toPositiveInt(value: unknown, fallback: number): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, n);
}

function findSimulationEntity(world: World): Entity | undefined {
  return world.getEntities().find((e) => e.hasComponent(GameOfLifeGrid as any) && e.hasComponent(GameOfLifeRuntime as any));
}

function removeSimulationEntities(world: World): void {
  const ids = world
    .getEntities()
    .filter((e) => e.hasComponent(GameOfLifeGrid as any) && e.hasComponent(GameOfLifeRuntime as any))
    .map((e) => e.id);

  for (const id of ids) {
    world.removeEntity(id);
  }
}

export class GameOfLifeCreationService implements IEntityCreationService {
  getName(): string {
    return "GameOfLifeCreation";
  }

  supports(kind: string): boolean {
    return kind === "game-of-life";
  }

  createPhysicsObject(_params: PhysicsCreationParamsBase): Entity {
    throw new Error("GameOfLifeCreationService does not support createPhysicsObject()");
  }

  createFromUIState(state: Record<string, any>, world: World): void {
    const kind = state.kind || state.shape;
    if (kind !== "game-of-life") return;

    const action = state.action;

    // (Re)create entity when explicit size is provided and differs.
    const requestedWidth = state.width !== undefined ? toPositiveInt(state.width, 32) : undefined;
    const requestedHeight = state.height !== undefined ? toPositiveInt(state.height, 32) : undefined;

    let entity = findSimulationEntity(world);

    const hasSizeRequest = requestedWidth !== undefined || requestedHeight !== undefined;
    if (!entity && hasSizeRequest) {
      const width = requestedWidth ?? 32;
      const height = requestedHeight ?? 32;
      entity = this.createNewEntity(world, width, height);
    } else if (!entity && !hasSizeRequest) {
      entity = this.createNewEntity(world, 32, 32);
    } else if (entity && hasSizeRequest) {
      const grid = entity.getComponent(GameOfLifeGrid as any) as GameOfLifeGrid;
      const width = requestedWidth ?? grid.width;
      const height = requestedHeight ?? grid.height;

      if (width !== grid.width || height !== grid.height) {
        removeSimulationEntities(world);
        entity = this.createNewEntity(world, width, height);
      }
    }

    if (!entity) return;

    if (action === "randomize") {
      const seed = toPositiveInt(state.seed, 1);
      const fill = clamp01(state.fill, 0.35);

      const grid = entity.getComponent(GameOfLifeGrid as any) as GameOfLifeGrid;
      const rnd = mulberry32(seed);

      for (let y = 0; y < grid.height; y++) {
        for (let x = 0; x < grid.width; x++) {
          grid.cells[y][x] = rnd() < fill;
        }
      }
    }

    if (action === "clear") {
      const grid = entity.getComponent(GameOfLifeGrid as any) as GameOfLifeGrid;
      for (let y = 0; y < grid.height; y++) {
        for (let x = 0; x < grid.width; x++) {
          grid.cells[y][x] = false;
        }
      }
    }
  }

  private createNewEntity(world: World, width: number, height: number): Entity {
    const entity = new Entity();
    entity.addComponent(new GameOfLifeGrid(createEmptyCells(width, height)));
    entity.addComponent(new GameOfLifeRuntime());
    world.addEntity(entity);
    return entity;
  }
}
