import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { EVT_RUNTIME_PERF_STATS } from "@core/runtimeEvents";
import { System } from "@core/System";
import { World } from "@core/World";
import { PhysicsBody } from "../../components/PhysicsBody";
import { MetricsSamplerSystem } from "../../systems/MetricsSamplerSystem";

describe("MetricsSamplerSystem", () => {
  let world: World;
  let eventBus: ApplicationEventBus;
  let system: MetricsSamplerSystem;

  beforeEach(() => {
    world = {
      addEntity: jest.fn(),
      getEntities: jest.fn().mockReturnValue([]),
      addSystem: jest.fn(),
      getSystems: jest.fn().mockReturnValue([]),
      run: jest.fn(),
    } as any;
    eventBus = new ApplicationEventBus();
    system = new MetricsSamplerSystem(world as any, eventBus as any, {
      sampleEvery: 3,
    });
  });

  it("does not modify events before sample interval", () => {
    const received: any[] = [];
    eventBus.subscribe(EVT_RUNTIME_PERF_STATS, (p) => received.push(p));
    // Simulate two updates (< sampleEvery)
    (system as any).execute([], 16);
    (system as any).execute([], 16);
    // Manually publish a baseline runtime-performance-stats event as studio would
    eventBus.publish(EVT_RUNTIME_PERF_STATS, {
      fps: 60,
      frameTime: 16.6,
      totalFrames: 120,
    });
    expect(received[0].bodyCount).toBeUndefined();
  });

  it("enriches runtime-performance-stats event at or after interval with physics metrics", () => {
    // Seed bodies
    const e1 = new Entity();
    e1.addComponent(new PhysicsBody());
    const e2 = new Entity();
    e2.addComponent(new PhysicsBody());
    (world.getEntities as jest.Mock).mockReturnValue([e1, e2]);
    const received: any[] = [];
    eventBus.subscribe(EVT_RUNTIME_PERF_STATS, (p) => received.push(p));
    // Advance updates to reach sampling interval (sampleEvery=3)
    (system as any).execute([], 16);
    (system as any).execute([], 16);
    (system as any).execute([], 16);
    // Publish base stats (Studio behavior) after sampling pass
    eventBus.publish(EVT_RUNTIME_PERF_STATS, {
      fps: 55,
      frameTime: 18,
      totalFrames: 300,
    });
    const enriched = received.pop();
    expect(enriched.bodyCount).toBe(2);
    expect(typeof enriched.physicsStepMs).toBe("number");
    expect(enriched.physicsStepMs).toBeGreaterThanOrEqual(0);
  });
});
