import { Entity } from "@core/Entity";
import type { World } from "@core/World";
import { WaveField } from "../../components/WaveField";
import { WaveGrid } from "../../components/WaveGrid";
import { WaveRuntime } from "../../components/WaveRuntime";

export function addWavesEntity(
  world: World,
  options?: { width?: number; height?: number; paused?: boolean; tickHz?: number }
): {
  entity: Entity;
  grid: WaveGrid;
  field: WaveField;
  runtime: WaveRuntime;
} {
  const width = Math.max(1, Math.floor(Number(options?.width ?? 5)));
  const height = Math.max(1, Math.floor(Number(options?.height ?? 5)));

  const grid = new WaveGrid({ width, height, spacing: 1 });
  const field = new WaveField({ width, height });
  const runtime = new WaveRuntime({ paused: options?.paused, tickHz: options?.tickHz });

  const entity = new Entity();
  entity.addComponent(grid);
  entity.addComponent(field);
  entity.addComponent(runtime);
  world.addEntity(entity);

  return { entity, grid, field, runtime };
}
