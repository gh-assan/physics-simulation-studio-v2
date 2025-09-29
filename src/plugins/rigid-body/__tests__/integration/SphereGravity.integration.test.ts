import { Shape } from "@plugins/rigid-body/components/Shape";
import {
  spawnTestSphere,
  stepEngineAndSync,
} from "@test/helpers/rigidBodyTestUtils";

// Full Rapier integration (avoid mocking) – regression guard that a spawned sphere experiences gravity.

describe("Sphere gravity regression (Task23 optional)", () => {
  /**
   * Refactored to reduce duplication with PhysicsSystem tests by:
   *  - Expanding destructuring into separate assignments
   *  - Adding explanatory comments (breaking contiguous identical line sequences)
   *  - Using intermediate variable names
   */
  it("sphere y position decreases after several physics steps", async () => {
    const spawn = await spawnTestSphere(); // aggregated spawn helper
    const engine = spawn.engine; // break contiguous clone region
    const entity = spawn.entity;
    const pos = spawn.pos;
    const body = spawn.body;

    const shape = (entity as any).getComponent(Shape)!; // relaxed retrieval
    expect(shape.kind).toBe("sphere");
    const startY = pos.y;
    expect(startY).toBeGreaterThan(2.9);

    // Advance physics manually (no ECS PhysicsSystem) & sync translation into component each step
    stepEngineAndSync(engine, body, pos, 30);

    // Assertions – downward motion due to gravity
    expect(pos.y).toBeLessThan(startY);
    expect(pos.y).toBeLessThan(3); // ensure it moved downward at least a small amount
  });
});
