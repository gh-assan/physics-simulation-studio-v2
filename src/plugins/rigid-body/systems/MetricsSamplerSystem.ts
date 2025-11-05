import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { BaseSystem } from "@core/plugin-helpers/systems";
import { EVT_RUNTIME_PERF_STATS } from "@core/runtimeEvents";
import { World } from "@core/World";
import { PhysicsBody } from "../components/PhysicsBody";

export interface MetricsSamplerOptions {
  sampleEvery?: number;
}

// This system enriches the next emitted runtime performance stats payload after
// a sampling interval by temporarily marking a pending enrichment and mutating
// the payload in-place (keeps event surface minimal).
export class MetricsSamplerSystem extends BaseSystem {
  private frameCounter = 0;
  private readonly sampleEvery: number;
  private pendingEnrich = false;
  private subscribed = false;
  private lastStepMs = 0; // Placeholder timing; would integrate real physics step timing if exposed.

  constructor(
    world: World,
    private eventBus: ApplicationEventBus,
    options: MetricsSamplerOptions = {}
  ) {
    super(world);
    this.sampleEvery = options.sampleEvery ?? 30;
  }

  protected shouldProcessEntity(entity: Entity): boolean {
    return entity.getComponent?.(PhysicsBody as any) !== undefined;
  }

  protected onBeforeProcess(_dtSeconds: number): void {
    this.frameCounter++;
    if (this.frameCounter >= this.sampleEvery) {
      this.frameCounter = 0;
      this.prepareEnrichment();
    }
  }

  protected processEntities(entities: Entity[], _dtSeconds: number): void {
    // Entities are counted during enrichment, no per-frame processing needed
    // The actual enrichment happens when the event is published
  }

  private prepareEnrichment(): void {
    if (this.pendingEnrich) return; // already waiting
    this.pendingEnrich = true;
    if (!this.subscribed) {
      this.eventBus.subscribe(EVT_RUNTIME_PERF_STATS as any, (payload: any) => {
        if (!this.pendingEnrich) return;

        // Count physics bodies using BaseSystem's filtering
        const entities = this.world.getEntities?.() || [];
        const bodyCount = entities.filter((e) => this.shouldProcessEntity(e)).length;

        payload.bodyCount = bodyCount;
        payload.physicsStepMs = this.lastStepMs;
        this.pendingEnrich = false;
      });
      this.subscribed = true;
    }
  }
}
