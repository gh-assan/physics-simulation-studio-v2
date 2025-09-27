/**
 * Task 17 - Mass Color Gradient Flag Tests (RED FIRST)
 * Verifies that when RB_MASS_COLORING is enabled, renderer produces different
 * colors for entities with distinct masses, and when disabled all colors are identical.
 */
import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { PhysicsBody } from "../../components/PhysicsBody";
import { Position } from "../../components/Position";
import { Rotation } from "../../components/Rotation";
import { RigidBodyRenderer } from "../../RigidBodyRenderer";

// Augment type locally for test hook instead of using @ts-ignore
interface TestableRigidBodyRenderer extends RigidBodyRenderer {
  __test_getColor(id: string): string | undefined;
}

class MockGraphicsManager {
  addMesh(): void {}
  updateMesh(): void {}
  removeMesh(): void {}
}

function makeEntity(mass: number): Entity {
  const e = new Entity();
  e.addComponent(new Position(0, 1 + Math.random(), 0));
  e.addComponent(new Rotation(0, 0, 0, 1));
  e.addComponent(new PhysicsBody(mass, 0.5, 0.1));
  return e;
}

describe("Task17: Mass Color Gradient Flag", () => {
  const masses = [0.5, 1.5, 3.0, 4.8];

  it("produces uniform color set when flag disabled", () => {
    const world = new World();
    const gm = new MockGraphicsManager();
    const renderer = new RigidBodyRenderer(gm as any, world);
    masses.forEach((m) => world.addEntity(makeEntity(m)));
    renderer.update({} as any, {} as any, 16);
    const testRenderer = renderer as TestableRigidBodyRenderer;
    const colors: string[] = masses.map(
      (_, i) => testRenderer.__test_getColor(world.getEntities()[i].id) || "",
    );
    const unique = new Set(colors.filter(Boolean));
    expect(unique.size).toBe(1); // all same when disabled
  });

  it("produces varied colors when RB_MASS_COLORING=1", () => {
    (process as any).env.RB_MASS_COLORING = "1";
    const world = new World();
    const gm = new MockGraphicsManager();
    const renderer = new RigidBodyRenderer(gm as any, world);
    masses.forEach((m) => world.addEntity(makeEntity(m)));
    renderer.update({} as any, {} as any, 16);
    const testRenderer = renderer as TestableRigidBodyRenderer;
    const colors: string[] = masses.map(
      (_, i) => testRenderer.__test_getColor(world.getEntities()[i].id) || "",
    );
    const unique = new Set(colors.filter(Boolean));
    expect(unique.size).toBeGreaterThan(2); // at least 3 distinct buckets
    delete (process as any).env.RB_MASS_COLORING;
  });
});
