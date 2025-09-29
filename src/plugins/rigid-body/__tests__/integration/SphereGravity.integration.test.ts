import { Shape } from "@plugins/rigid-body/components/Shape";
import {
  spawnTestSphere,
  stepEngineAndSync,
} from "@test/helpers/rigidBodyTestUtils";

// Full Rapier integration (avoid mocking) – regression guard that a spawned sphere experiences gravity.

describe("Sphere gravity regression (Task23 optional)", () => {
  it("sphere y position decreases after several physics steps", async () => {
    const { engine, entity, pos, body } = await spawnTestSphere();
    const shape = (entity as any).getComponent(Shape)!; // relaxed retrieval
    expect(shape.kind).toBe("sphere");
    const initialY = pos.y;
    expect(initialY).toBeGreaterThan(2.9);

    // Advance physics manually (no ECS PhysicsSystem here) & sync translation into component
    stepEngineAndSync(engine, body, pos, 30);

    expect(pos.y).toBeLessThan(initialY);
    expect(pos.y).toBeLessThan(3); // ensure it moved downward at least a small amount
  });
});
