import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { System } from "@core/System";
import { World } from "@core/World";
import { PhysicsBody } from "../components/PhysicsBody";

export interface MetricsSamplerOptions {
  sampleEvery?: number;
}

// This system piggybacks on externally published 'performance-stats' events
// by temporarily subscribing after its sampling interval is reached, enriching
// the next emitted payload in-place (object mutation) to avoid extra events.
export class MetricsSamplerSystem extends System {
  private frameCounter = 0;
  private readonly sampleEvery: number;
  private pendingEnrich = false;
  private subscribed = false;
  private lastStepMs = 0; // Placeholder timing; would integrate real physics step timing if exposed.

  constructor(
    private world: World,
    private eventBus: ApplicationEventBus,
    options: MetricsSamplerOptions = {},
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
      this.eventBus.subscribe("performance-stats" as any, (payload: any) => {
        if (!this.pendingEnrich) return; // skip if not scheduled
        // Count physics bodies
        let bodyCount = 0;
        const entities = this.world.getEntities?.() || [];
        for (const e of entities) {
          if (e.getComponent?.(PhysicsBody as any)) bodyCount++;
        }
        // Add enrichment fields (kept small / flat)
        payload.bodyCount = bodyCount;
        payload.physicsStepMs = this.lastStepMs; // currently zero unless integrated with timing
        this.pendingEnrich = false; // reset for next interval
      });
      this.subscribed = true;
    }
  }
}
