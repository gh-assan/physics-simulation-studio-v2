import { createRegisteredPlugin, makeServiceBag } from "@plugins/solar-system/__tests__/helpers/solarSystemPluginTestUtils";

/**
 * Visual initialization test (expected failing initially):
 * - setActive(true) should create one mesh per body (>=2).
 * - setActive(false) should hide meshes (visible=false) without removing array refs.
 */

describe("SolarSystemPlugin visuals", () => {
  interface MockObject3D {
    visible: boolean;
    position: { set(x: number, y: number, z: number): void };
    __isSolar?: boolean;
  }

  function makeMockScene() {
    const objects: MockObject3D[] = [];
    return {
      objects,
      add(obj: any) {
        objects.push(obj);
      },
    };
  }

  it("creates and toggles visibility of body visuals", () => {
    const scene = makeMockScene();
    const _bag = makeServiceBag({ renderingHost: { getScene: () => scene } } as any); // underscore to satisfy lint (intentionally unused direct reference)
    const { plugin } = createRegisteredPlugin({ renderingHost: { getScene: () => scene } });

    // No visuals yet (activation not called)
    expect(scene.objects.length).toBe(0);

    plugin.setActive(true);
    expect(scene.objects.length).toBeGreaterThanOrEqual(2);
    expect(scene.objects.every((o: any) => o.visible)).toBe(true);

    plugin.setActive(false);
    expect(scene.objects.length).toBeGreaterThanOrEqual(2); // not removed
    expect(scene.objects.every((o: any) => !o.visible)).toBe(true);
  });
});
