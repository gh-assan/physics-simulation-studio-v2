import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { EVT_RUNTIME_PERF_STATS } from "@core/runtimeEvents";
import { System } from "@core/System";
import { World } from "@core/World";
import { PhysicsBody } from "../components/PhysicsBody";

export interface MetricsSamplerOptions {
  sampleEvery?: number;
}

// This system enriches the next emitted runtime performance stats payload after
// a sampling interval by temporarily marking a pending enrichment and mutating
// the payload in-place (keeps event surface minimal).
export class MetricsSamplerSystem extends System {
  private frameCounter = 0;
  private readonly sampleEvery: number;
  private pendingEnrich = false;
  private subscribed = false;
  private lastStepMs = 0; // Placeholder timing; would integrate real physics step timing if exposed.

  constructor(
    private world: World,
    private eventBus: ApplicationEventBus,
    options: MetricsSamplerOptions = {}
  ) {
    super();
    this.sampleEvery = options.sampleEvery ?? 30;
  }
  // Task 15 migration: instance-owned execute() replacing prototype update()
  // Arrow ensures hasOwnProperty(execute) === true for conformity test.
  execute = (_entities: any[], _delta: number): void => {
    this.frameCounter++;
    if (this.frameCounter >= this.sampleEvery) {
      this.frameCounter = 0;
      this.prepareEnrichment();
    }
  };

  private prepareEnrichment(): void {
    if (this.pendingEnrich) return; // already waiting
    this.pendingEnrich = true;
    if (!this.subscribed) {
      this.eventBus.subscribe(EVT_RUNTIME_PERF_STATS as any, (payload: any) => {
        if (!this.pendingEnrich) return;
        let bodyCount = 0;
        const entities = this.world.getEntities?.() || [];
        for (const e of entities) {
          if (e.getComponent?.(PhysicsBody as any)) bodyCount++;
        }
        payload.bodyCount = bodyCount;
        payload.physicsStepMs = this.lastStepMs;
        this.pendingEnrich = false;
      });
      this.subscribed = true;
    }
  }
}
