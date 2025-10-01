import { EVT_RUNTIME_LOOP_PERF } from "@core/runtimeEvents";
import { IRuntimeLoopV2 } from "@interfaces/IRuntimeLoopV2";
import { IRuntimeScheduler } from "@interfaces/IRuntimeScheduler";

/**
 * RuntimeScheduler – simple in-memory implementation.
 * Not aware of rendering or physics specifics.
 */
export class RuntimeScheduler implements IRuntimeScheduler {
  private loops: IRuntimeLoopV2[] = [];
  private sorted = false;
  // Profiling state: map loop id -> metrics
  private metrics = new Map<string, { last: number; max: number; avg: number; samples: number }>();
  private publishIntervalMs = 500;
  private lastPublish = 0;
  private eventBus?: { publish: (evt: string, payload: any) => void };

  /** Optional injection of event bus so scheduler can publish performance metrics */
  public setEventBus(bus: { publish: (evt: string, payload: any) => void }) {
    this.eventBus = bus;
  }

  register(loop: IRuntimeLoopV2): void {
    if (this.loops.find((l) => l.id === loop.id)) return; // ignore duplicate
    this.loops.push(loop);
    this.sorted = false;
  }

  unregister(id: string): void {
    this.loops = this.loops.filter((l) => l.id !== id);
  }

  private ensureSorted(): void {
    if (this.sorted) return;
    this.loops.sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
    this.sorted = true;
  }

  tick(dt: number): void {
    this.ensureSorted();
    for (const loop of this.loops) {
      if (loop.active === false) continue;
      const start = typeof performance !== "undefined" ? performance.now() : Date.now();
      try {
        loop.tick(dt);
      } catch {
        /* ignore loop error */
      } finally {
        const end = typeof performance !== "undefined" ? performance.now() : Date.now();
        const elapsed = end - start;
        const m = this.metrics.get(loop.id) || { last: 0, max: 0, avg: 0, samples: 0 };
        m.last = elapsed;
        if (elapsed > m.max) m.max = elapsed;
        m.samples += 1;
        m.avg += (elapsed - m.avg) / m.samples;
        this.metrics.set(loop.id, m);
      }
    }
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (this.eventBus && now - this.lastPublish >= this.publishIntervalMs) {
      this.lastPublish = now;
      const loops = [...this.metrics.entries()].map(([id, m]) => ({ id, last: m.last, max: m.max, avg: m.avg }));
      this.eventBus.publish(EVT_RUNTIME_LOOP_PERF, { loops } as any);
    }
  }

  async initAll(): Promise<void> {
    this.ensureSorted();
    for (const loop of this.loops) {
      if (typeof loop.init === "function") {
        await loop.init();
      }
    }
  }

  async shutdownAll(): Promise<void> {
    // reverse order
    const ordered = [...this.loops].sort((a, b) => (b.priority ?? 100) - (a.priority ?? 100));
    for (const loop of ordered) {
      if (typeof loop.shutdown === "function") {
        await loop.shutdown();
      }
    }
  }

  getDiagnostics(): { loops: { id: string; priority: number; active: boolean; last?: number; max?: number; avg?: number }[] } {
    return {
      loops: this.loops.map((l) => {
        const m = this.metrics.get(l.id);
        return {
          id: l.id,
          priority: l.priority ?? 100,
          active: l.active !== false,
          last: m?.last,
          max: m?.max,
          avg: m?.avg,
        };
      }),
    };
  }
}
