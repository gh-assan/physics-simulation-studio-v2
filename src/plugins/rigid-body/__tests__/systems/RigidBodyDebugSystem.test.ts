import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { EVT_PHYSICS_DEBUG } from "@core/runtimeEvents";
import { World } from "@core/World";
import { DebugFlags } from "@plugins/rigid-body/components/DebugFlags";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { RigidBodyDebugSystem } from "@plugins/rigid-body/systems/RigidBodyDebugSystem";

describe("RigidBodyDebugSystem (gating & overlays)", () => {
  let world: World;
  let eventBus: ApplicationEventBus;
  let system: RigidBodyDebugSystem;

  beforeEach(() => {
    world = {
      addEntity: jest.fn(),
      getEntities: jest.fn().mockReturnValue([]),
      addSystem: jest.fn(),
      getSystems: jest.fn().mockReturnValue([]),
      run: jest.fn(),
    } as any;
    eventBus = new ApplicationEventBus();
    system = new RigidBodyDebugSystem(world as any, eventBus as any);
  });

  it("does nothing when no DebugFlags present", () => {
    (system as any).execute([], 16);
    expect((system as any).lastOverlayCount || 0).toBe(0);
  });

  it("does nothing when DebugFlags all false", () => {
    const e = new Entity();
    e.addComponent(new DebugFlags());
    (world.getEntities as jest.Mock).mockReturnValue([e]);
    (system as any).execute([], 16);
    expect((system as any).lastOverlayCount || 0).toBe(0);
  });

  it("creates overlays (count > 0) when showVelocity enabled and entity has PhysicsBody+Position", () => {
    const e = new Entity();
    e.addComponent(new DebugFlags({ showVelocity: true }));
    const pb = new PhysicsBody();
    (pb as any).vx = 1;
    (pb as any).vy = 2;
    (pb as any).vz = 0;
    e.addComponent(pb);
    e.addComponent(new Position(0, 0, 0));
    (world.getEntities as jest.Mock).mockReturnValue([e]);
    (system as any).execute([], 16);
    expect((system as any).lastOverlayCount).toBeGreaterThan(0);
    // Should emit a debug snapshot event (to be added) summarizing overlays
    const debugEvents = (eventBus.getDiagnosticsSnapshot?.() || []).filter((d) => d.event === EVT_PHYSICS_DEBUG);
    // Failing expectation until event is implemented
    expect(debugEvents.length).toBeGreaterThan(0);
  });

  it("cleans up overlays when flag toggled off", () => {
    const e = new Entity();
    const flags = new DebugFlags({ showVelocity: true });
    e.addComponent(flags);
    const pb = new PhysicsBody();
    (pb as any).vx = 1;
    (pb as any).vy = 0;
    (pb as any).vz = 0;
    e.addComponent(pb);
    e.addComponent(new Position(0, 0, 0));
    (world.getEntities as jest.Mock).mockReturnValue([e]);
    (system as any).execute([], 16);
    expect((system as any).lastOverlayCount).toBeGreaterThan(0);
    // toggle off
    flags.showVelocity = false;
    (system as any).execute([], 16);
    expect((system as any).lastOverlayCount).toBe(0);
  });
});
