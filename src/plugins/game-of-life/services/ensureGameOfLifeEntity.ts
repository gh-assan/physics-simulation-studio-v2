import { Entity } from "@core/Entity";
import type { World } from "@core/World";
import { GameOfLifeGrid } from "../components/GameOfLifeGrid";
import { GameOfLifeRuntime } from "../components/GameOfLifeRuntime";
import { createEmptyCells } from "../utils/grid";

export function ensureGameOfLifeEntity(world: World, options?: { width?: number; height?: number }): Entity {
  const existing = world.getEntities().find((e) => e.hasComponent(GameOfLifeGrid as any) && e.hasComponent(GameOfLifeRuntime as any));
  if (existing) return existing;

  const width = Math.max(1, Math.floor(Number(options?.width ?? 32)));
  const height = Math.max(1, Math.floor(Number(options?.height ?? 32)));

  const entity = new Entity();
  entity.addComponent(new GameOfLifeGrid(createEmptyCells(width, height)));
  entity.addComponent(new GameOfLifeRuntime());

  world.addEntity(entity);
  return entity;
}
