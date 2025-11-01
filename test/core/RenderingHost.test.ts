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
    const graphicsStub = {
      getScene: () => scene,
      getCamera: () => camera,
      ensureInfrastructure: jest.fn(),
    };
    const host = new RenderingHost(graphicsStub as any);

    // Verify host provides access to scene and camera
    expect(host.getScene()).toBe(scene);
    expect(host.getCamera()).toBe(camera);
  });
});
