import type { Entity } from "@core/Entity";
import { System } from "@core/System";
import { WaveField } from "../components/WaveField";
import { WaveGrid } from "../components/WaveGrid";
import { WaveRuntime } from "../components/WaveRuntime";
import { stepWave2D } from "../rules/WaveEquation2D";

export class WaveTickSystem extends System {
  public execute = (entities: Entity[], deltaMs: number): void => {
    const delta = Number(deltaMs) || 0;

    for (let i = 0; i < entities.length; i++) {
      this.tickEntity(entities[i], delta);
    }
  };

  private tickEntity(entity: Entity, deltaMs: number): void {
    const grid = entity.getComponent(WaveGrid as any) as WaveGrid | undefined;
    const field = entity.getComponent(WaveField as any) as WaveField | undefined;
    const runtime = entity.getComponent(WaveRuntime as any) as WaveRuntime | undefined;
    if (!grid || !field || !runtime) return;
    if (runtime.paused) return;

    const tickHz = Number(runtime.tickHz);
    if (!Number.isFinite(tickHz) || tickHz <= 0) return;

    runtime.accumulatorMs += deltaMs;
    const intervalMs = 1000 / tickHz;

    while (runtime.accumulatorMs >= intervalMs) {
      const next = stepWave2D({ width: grid.width, height: grid.height, uPrev: field.uPrev, u: field.u }, { dt: intervalMs / 1000, dx: grid.spacing, c: runtime.waveSpeed, damping: runtime.damping });

      field.uPrev = next.uPrev;
      field.u = next.u;
      runtime.accumulatorMs -= intervalMs;
    }
  }
}
