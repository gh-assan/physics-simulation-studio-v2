import { RenderingHost } from "@core/RenderingHost";

describe("RenderingHost", () => {
  it("adds and removes objects with assigned ids", () => {
    const scene: any = {
      children: [],
      add(o: any) {
        this.children.push(o);
      },
      remove(o: any) {
        this.children = this.children.filter((c: any) => c !== o);
      },
    };
    const camera: any = {};
    const graphicsStub = {
      getScene: () => scene,
      getCamera: () => camera,
      ensureInfrastructure: jest.fn(),
    };
    const host = new RenderingHost(graphicsStub as any);
    const obj: any = { userData: {}, position: { copy: jest.fn() }, quaternion: { copy: jest.fn() } };
    host.addObject("a", obj as any);
    expect(scene.children.length).toBe(1);
    expect(host.getObject("a")).toBe(obj);
    host.removeObject("a");
    expect(scene.children.length).toBe(0);
  });

  it("forwards mesh helper calls when underlying graphics implements them", () => {
    const scene: any = {
      children: [],
      add(o: any) {
        this.children.push(o);
      },
      remove(o: any) {
        this.children = this.children.filter((c: any) => c !== o);
      },
    };
    const camera: any = {};
    const addMesh = jest.fn();
    const updateMesh = jest.fn();
    const removeMesh = jest.fn();
    const graphicsStub = {
      getScene: () => scene,
      getCamera: () => camera,
      ensureInfrastructure: jest.fn(),
      addMesh,
      updateMesh,
      removeMesh,
    };
    const host = new RenderingHost(graphicsStub as any);
    host.addMesh("m1", { x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0, w: 1 }, "cube");
    expect(addMesh).toHaveBeenCalled();
    host.updateMesh("m1", { x: 4, y: 5, z: 6 }, { x: 0, y: 0, z: 0, w: 1 });
    expect(updateMesh).toHaveBeenCalled();
    host.removeMesh("m1");
    expect(removeMesh).toHaveBeenCalled();
  });
});
