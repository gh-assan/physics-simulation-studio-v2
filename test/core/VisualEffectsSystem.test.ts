import { VisualEffectsSystem } from "@core/VisualEffectsSystem";

describe("VisualEffectsSystem", () => {
  class DummyGraphics {
    private meshes = new Map<string, any>();
    addMesh(id: string) {
      this.meshes.set(id, { userData: {}, position: { x: 0, y: 0, z: 0 } });
    }
    getMesh(id: string) {
      return this.meshes.get(id);
    }
  }

  it("applies and decays collision flash over two updates", () => {
    const gfx = new DummyGraphics();
    gfx.addMesh("a");
    const vfx = new VisualEffectsSystem(gfx as any);
    vfx.flashCollision(["a"]);
    expect(gfx.getMesh("a").userData.__collisionFlash).toBe(true);
    vfx.update(); // frames: 2 -> 1
    expect(gfx.getMesh("a").userData.__collisionFlash).toBe(true);
    vfx.update(); // frames: 1 -> removed
    expect(gfx.getMesh("a").userData.__collisionFlash).toBeUndefined();
  });

  it("defers flash until mesh exists", () => {
    const gfx = new DummyGraphics();
    const vfx = new VisualEffectsSystem(gfx as any);
    vfx.flashCollision(["pending"]);
    // Not yet created
    vfx.update();
    expect(gfx.getMesh("pending")).toBeUndefined();
    gfx.addMesh("pending");
    vfx.update(); // apply pending
    expect(gfx.getMesh("pending").userData.__collisionFlash).toBe(true);
  });
});
