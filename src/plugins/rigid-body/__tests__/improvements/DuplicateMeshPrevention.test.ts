/**
 * Task 17 - Duplicate Mesh Prevention Test (TDD First)
 * Ensures RigidBodyRenderer only calls addMesh once per entity even across multiple update cycles.
 * Will fail until renderer gains internal guard logic or GraphicsManager mock integration is enhanced.
 */
import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { Position } from "../../components/Position";
import { Rotation } from "../../components/Rotation";
import { RigidBodyRenderer } from "../../RigidBodyRenderer";

class MockGraphicsManager {
  public addCalls: string[] = [];
  public updateCalls: string[] = [];
  addMesh(id: string, _pos: any, _rot: any, _kind: string) {
    this.addCalls.push(id);
  }
  updateMesh(id: string, _pos: any, _rot: any) {
    this.updateCalls.push(id);
  }
  removeMesh(): void {
    /* not needed */
  }
}

describe("Task17: Duplicate Mesh Prevention", () => {
  it("only adds mesh once per entity across multiple updates", () => {
    const world = new World();
    const gm = new MockGraphicsManager();
    const renderer = new RigidBodyRenderer(gm as any, world);

    const e = new Entity();
    e.addComponent(new Position(0, 1, 0));
    e.addComponent(new Rotation(0, 0, 0, 1));
    world.addEntity(e);

    // Simulate two frames
    renderer.update({} as any, {} as any, 16);
    renderer.update({} as any, {} as any, 16);

    expect(gm.addCalls.filter((id) => id === e.id).length).toBe(1);
    expect(
      gm.updateCalls.filter((id) => id === e.id).length,
    ).toBeGreaterThanOrEqual(1);
  });
});
