import { GraphicsManager } from "@core/GraphicsManager";

describe("GraphicsManager color determinism", () => {
  it("assigns same base color for same id regardless of creation order", () => {
    const gm1 = new GraphicsManager();
    gm1.addMesh("id-A", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");
    gm1.addMesh("id-B", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");
    const meshA1: any = (gm1 as any).getMesh("id-A");
    const color1 = meshA1?.userData?.__assignedColor;

    const gm2 = new GraphicsManager();
    gm2.addMesh("id-B", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");
    gm2.addMesh("id-A", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");
    const meshA2: any = (gm2 as any).getMesh("id-A");
    const color2 = meshA2?.userData?.__assignedColor;

    expect(color1).toBeDefined();
    expect(color2).toBeDefined();
    // Fails today because existingCount offsets the palette differently based on add order
    expect(color1).toBe(color2);
  });
});
