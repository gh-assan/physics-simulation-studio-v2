import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { EVT_RUNTIME_PERF_STATS } from "@core/runtimeEvents";
import { ILogger } from "@interfaces/ILogger";

export interface PerformanceSnapshot {
  fps: number;
  frameTime: number; // seconds
  totalFrames: number;
}

interface InternalMetrics extends PerformanceSnapshot {
  fpsHistory: number[];
}

export interface PerformanceTrackerOptions {
  intervalMs?: number; // emission throttle interval
}

/**
 * PerformanceTracker
 * Encapsulates frame timing aggregation, rolling FPS smoothing and optional panel management.
 * Emits `runtime-performance-stats` via provided event bus when interval elapses.
 */
export class PerformanceTracker {
  private metrics: InternalMetrics = {
    fps: 60,
    frameTime: 1 / 60,
    totalFrames: 0,
    fpsHistory: [],
  };
  private lastPerfEventTime = 0;
  private readonly intervalMs: number;
  private perfPanel?: { dispose: () => void };

  constructor(
    private bus: ApplicationEventBus,
    private logger: ILogger,
    opts: PerformanceTrackerOptions = {}
  ) {
    this.intervalMs = Math.max(100, opts.intervalMs ?? 500);
  }

  update(rawDeltaSeconds: number, nowMs: number): void {
    this.metrics.totalFrames++;
    this.metrics.frameTime = rawDeltaSeconds;
    const instantaneousFps = rawDeltaSeconds > 0 ? 1 / rawDeltaSeconds : 0;
    this.metrics.fpsHistory.push(instantaneousFps);
    if (this.metrics.fpsHistory.length > 60) this.metrics.fpsHistory.shift();
    if (this.metrics.fpsHistory.length > 0) {
      const avg = this.metrics.fpsHistory.reduce((a, b) => a + b, 0) / this.metrics.fpsHistory.length;
      this.metrics.fps = avg;
    }
    if (nowMs - this.lastPerfEventTime >= this.intervalMs) {
      this.lastPerfEventTime = nowMs;
      this.emit();
    }
  }

  snapshot(): PerformanceSnapshot {
    const { fps, frameTime, totalFrames } = this.metrics;
    return { fps, frameTime, totalFrames };
  }

  private emit() {
    try {
      this.bus.publish(EVT_RUNTIME_PERF_STATS, this.snapshot());
    } catch (e) {
      this.logger.warn?.("PerformanceTracker: emit failed", e);
    }
  }

  enablePanel(container?: HTMLElement): { dispose: () => void } {
    if (this.perfPanel) return this.perfPanel;
    const target = container || (typeof document !== "undefined" ? document.body : null);
    if (!target) {
      this.logger.warn?.("PerformanceTracker: cannot enable panel (no DOM)");
      return { dispose: () => {} };
    }
    const el = document.createElement("div");
    el.style.position = "fixed";
    el.style.right = "8px";
    el.style.bottom = "8px";
    el.style.padding = "6px 8px";
    el.style.background = "rgba(0,0,0,0.6)";
    el.style.color = "#0f0";
    el.style.font = "12px monospace";
    el.style.border = "1px solid #0f0";
    el.style.borderRadius = "4px";
    el.dataset["perfPanel"] = "true";
    el.textContent = "perf: -- fps";
    target.appendChild(el);
    const update = (p: PerformanceSnapshot) => {
      el.textContent = `fps:${p.fps.toFixed(1)} frame:${(p.frameTime * 1000).toFixed(2)}ms total:${p.totalFrames}`;
    };
    this.bus.subscribe(EVT_RUNTIME_PERF_STATS, update);
    const dispose = () => {
      this.bus.unsubscribe(EVT_RUNTIME_PERF_STATS, update);
      el.remove();
      if (this.perfPanel?.dispose === dispose) this.perfPanel = undefined;
    };
    this.perfPanel = { dispose };
    return this.perfPanel;
  }
}
