/**
 * Task 17 - Y Clamp Safeguard Test (RED FIRST)
 * Ensures entities below ground are clamped to >= 0 after PhysicsSystem step, with single warning behavior (event-based optional).
 */
import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { PhysicsBody } from "../../components/PhysicsBody";
import { Position } from "../../components/Position";
import { Rotation } from "../../components/Rotation";
import { PhysicsSystem } from "../../systems/PhysicsSystem";

interface TestablePhysicsSystem extends PhysicsSystem {
  __test_getClampCount(id: string): number | undefined;
}

// Minimal physics engine stub compatible with PhysicsSystem expectations
class StubPhysicsEngine {
  step(): void {}
  isInitialized(): boolean {
    return true;
  }
  getGravity() {
    return { x: 0, y: -9.81, z: 0 };
  }
}

describe("Task17: Y Clamp Safeguard", () => {
  it("clamps entity that penetrates below y=0 and does so only once", () => {
    const world = new World();
    const engine = new StubPhysicsEngine() as any;
    const sys = new PhysicsSystem(engine, world as any, undefined, undefined);
    const e = new Entity();
    e.addComponent(new Position(0, -2, 0));
    e.addComponent(new Rotation(0, 0, 0, 1));
    e.addComponent(new PhysicsBody(1, 0.5, 0.1));
    world.addEntity(e);

    sys.execute([], 16);
    const pos1 = e.getComponent(Position as any) as Position;
    expect(pos1.y).toBeGreaterThanOrEqual(0);

    // Drop below again artificially to verify single-warning dedupe & reclamp
    pos1.y = -1;
    sys.execute([], 16);
    const pos2 = e.getComponent(Position as any) as Position;
    expect(pos2.y).toBeGreaterThanOrEqual(0);

    const testSys = sys as unknown as TestablePhysicsSystem;
    const clampCount = testSys.__test_getClampCount(e.id);
    expect(clampCount).toBe(1); // only first penetration increments counter
  });
});
