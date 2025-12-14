import { Entity } from "@core/Entity";
import type { World } from "@core/World";
import { WaveField } from "../components/WaveField";
import { WaveGrid } from "../components/WaveGrid";
import { WaveRuntime } from "../components/WaveRuntime";

export function ensureWavesEntity(world: World, options?: { width?: number; height?: number }): Entity {
  const entities = world.getEntities();
  for (const entity of entities) {
    if (isWavesEntity(entity)) return entity;
  }

  const width = Math.max(1, Math.floor(Number(options?.width ?? 64)));
  const height = Math.max(1, Math.floor(Number(options?.height ?? 64)));

  const entity = new Entity();
  entity.addComponent(new WaveGrid({ width, height, spacing: 1 }));
  entity.addComponent(new WaveField({ width, height }));
  entity.addComponent(new WaveRuntime());

  world.addEntity(entity);
  return entity;
}

function isWavesEntity(entity: Entity): boolean {
  return entity.hasComponent(WaveGrid as any) && entity.hasComponent(WaveField as any) && entity.hasComponent(WaveRuntime as any);
}
