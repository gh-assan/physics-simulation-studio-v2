import { IRuntimeLoopV2 } from "@interfaces/IRuntimeLoopV2";
import { IRuntimeScheduler } from "@interfaces/IRuntimeScheduler";

/**
 * RuntimeScheduler – simple in-memory implementation.
 * Not aware of rendering or physics specifics.
 */
export class RuntimeScheduler implements IRuntimeScheduler {
  private loops: IRuntimeLoopV2[] = [];
  private sorted = false;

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
      try {
        loop.tick(dt);
      } catch {
        // swallow individual loop errors to avoid breaking frame – diagnostics TBD
      }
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

  getDiagnostics(): { loops: { id: string; priority: number; active: boolean }[] } {
    return {
      loops: this.loops.map((l) => ({ id: l.id, priority: l.priority ?? 100, active: l.active !== false })),
    };
  }
}
