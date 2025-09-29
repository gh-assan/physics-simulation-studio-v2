/**
 * Task 17 - Ground Plane Creation Test (TDD First)
 * Expects plugin registration to create (or ensure existence of) a ground entity
 * with PhysicsBody mass = Infinity (design decision for static ground) OR an isStatic flag once implemented.
 * Currently will fail until ground creation logic is added inside plugin initialization flow.
 */

import { getLogger } from "@core/SharedLogger";
import { World } from "@core/World";
import { PhysicsBody } from "../../components/PhysicsBody";
import { Position } from "../../components/Position";
import { RigidBodyPlugin } from "../../index";
import { PhysicsEngineAdapter } from "../../PhysicsEngineAdapter";

// Minimal stub for studio context pieces the plugin expects
const stubStudio = (world: World, physics: PhysicsEngineAdapter) =>
  ({
    world,
    physics,
    logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
    eventBus: { publish: jest.fn(), subscribe: jest.fn() },
    graphics: {
      /* not needed for this test */
    },
    renderOrchestrator: { registerRenderer: jest.fn() },
  }) as any;

describe("Task17: Ground Plane Creation", () => {
  it("creates a static ground entity at y=0", () => {
    const world = new World();
    // Use shared logger (already conforms to ILogger) instead of crafting inline object to satisfy types.
    const physicsEngine = new PhysicsEngineAdapter(getLogger());
    // For this test we only need plugin registration (ground creation is ECS only), so we pass a dummy rapier world object
    const plugin = new RigidBodyPlugin(physicsEngine, world);
    plugin.register({} as any, stubStudio(world, physicsEngine));

    const entities = world.getEntities();
    const groundCandidates = entities.filter((e) => {
      const pos = e.getComponent(Position as any) as Position | undefined;
      const body = e.getComponent(PhysicsBody as any) as PhysicsBody | undefined;
      return pos && Math.abs(pos.y) < 0.0001 && body && (body.mass === Infinity || (body as any).isStatic === true);
    });
    expect(groundCandidates.length).toBeGreaterThanOrEqual(1);
  });
});
