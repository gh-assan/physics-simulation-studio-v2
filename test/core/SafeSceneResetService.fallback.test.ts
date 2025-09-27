import { SafeSceneResetService } from "@core/SafeSceneResetService";

describe("SafeSceneResetService fallback behavior", () => {
  it("returns skippedInfra=true and does not throw when scene lacks add/remove", () => {
    const service = new SafeSceneResetService();
    const fakeScene: any = {
      children: [{ type: "Mesh" }, { type: "AmbientLight" }],
    }; // no add/remove
    const summary = service.reset(fakeScene);
    expect(summary.skippedInfra).toBe(true);
    expect(summary.removed).toBeGreaterThanOrEqual(1);
    expect(summary.infraCount).toBe(0);
  });

  it("invokes ensureInfrastructure callback when provided", () => {
    const service = new SafeSceneResetService();
    const removedObj = { type: "Mesh" };
    const ambient = { type: "AmbientLight" };
    const scene: any = {
      children: [removedObj, ambient],
      remove(obj: any) {
        this.children = this.children.filter((c: any) => c !== obj);
      },
      add(obj: any) {
        this.children.push(obj);
      },
    };
    const callback = jest.fn(() => ({ added: 2, total: 3 }));
    const summary = service.reset(scene, callback);
    expect(callback).toHaveBeenCalled();
    expect(summary.skippedInfra).toBe(false);
    expect(summary.infraCount).toBe(3);
    expect(summary.removed).toBe(1);
  });
});
