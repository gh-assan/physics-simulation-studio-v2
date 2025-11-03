import { VisualEffectsSystem } from "@core/VisualEffectsSystem";

describe("VisualEffectsSystem", () => {
  class DummyRegistry {
    private meshes = new Map<string, any>();
    addMesh(id: string) {
      this.meshes.set(id, { userData: {}, position: { x: 0, y: 0, z: 0 } });
    }
    get(id: string) {
      return this.meshes.get(id);
    }
  }

  it("applies and decays collision flash over two updates", () => {
    const registry = new DummyRegistry();
    registry.addMesh("a");
    const vfx = new VisualEffectsSystem(registry as any);
    vfx.flashCollision(["a"]);
    expect(registry.get("a").userData.__collisionFlash).toBe(true);
    vfx.update(); // frames: 2 -> 1
    expect(registry.get("a").userData.__collisionFlash).toBe(true);
    vfx.update(); // frames: 1 -> removed
    expect(registry.get("a").userData.__collisionFlash).toBeUndefined();
  });

  it("defers flash until mesh exists", () => {
    const registry = new DummyRegistry();
    const vfx = new VisualEffectsSystem(registry as any);
    vfx.flashCollision(["pending"]);
    // Not yet created
    vfx.update();
    expect(registry.get("pending")).toBeUndefined();
    registry.addMesh("pending");
    vfx.update(); // apply pending
    expect(registry.get("pending").userData.__collisionFlash).toBe(true);
  });
});
