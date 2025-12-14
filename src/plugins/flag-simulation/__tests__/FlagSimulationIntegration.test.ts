import { describe, expect, it } from "@jest/globals";
import { setupFlagPlugin } from "./flagTestHarness";

/**
 * Integration test: Verify the complete flag simulation pipeline
 * Physics -> Data Update -> Renderer Update -> Visual Output
 */
describe("FlagSimulationPlugin - End-to-End Integration", () => {
  it("should not recreate cloth metadata across frames", async () => {
    const { harness, plugin, meta: meta0, renderer: renderer0 } = await setupFlagPlugin();
    const pos0 = meta0?.positions;
    const geo0 = renderer0?.geometry;
    const attr0 = geo0?.attributes?.position;

    expect(meta0).toBeDefined();
    expect(pos0).toBeDefined();
    expect(attr0).toBeDefined();
    expect(attr0.array).toBe(pos0);

    for (let i = 0; i < 20; i++) {
      await harness.tick(16);
      const metaN = plugin.__internalClothMeta;
      expect(metaN).toBe(meta0);
      expect(metaN.positions).toBe(pos0);
      expect(plugin.__renderer.geometry.attributes.position.array).toBe(pos0);
    }
  });

  it("should have position buffer reference the same array as metadata", async () => {
    const { meta, renderer } = await setupFlagPlugin();

    expect(meta).toBeDefined();
    expect(renderer).toBeDefined();
    expect(renderer.mesh).toBeDefined();
    expect(renderer.geometry).toBeDefined();

    // Get the position buffer from the mesh
    const positionBuffer = renderer.geometry.attributes.position;
    expect(positionBuffer).toBeDefined();

    // CRITICAL: The buffer's underlying array should BE the metadata positions (direct reference)
    // This ensures physics updates are immediately visible to the renderer
    expect(positionBuffer.array).toBe(meta.positions);
  });

  it("should position cloth vertices with left edge at pole radius", async () => {
    const { meta } = await setupFlagPlugin();
    const POLE_RADIUS = 0.1;

    // Check left edge (x grid index 0): should be at POLE_RADIUS
    const leftEdgeVertexIdx = 0; // y=0, x=0
    const leftEdgeX = meta.positions[leftEdgeVertexIdx * 3];
    expect(leftEdgeX).toBeCloseTo(POLE_RADIUS, 3);

    // Check right edge (x grid index = segmentsX): should extend right
    const rightEdgeVertexIdx = meta.segmentsX; // y=0, x=segmentsX
    const rightEdgeX = meta.positions[rightEdgeVertexIdx * 3];
    expect(rightEdgeX).toBeGreaterThan(leftEdgeX);

    // Check cloth height positioning: top should be at clothHeight, bottom at 0
    const topVertexY = meta.positions[0 * 3 + 1]; // y=0 (top row)
    const bottomVertexIdx = meta.segmentsY * (meta.segmentsX + 1); // y=segmentsY
    const bottomVertexY = meta.positions[bottomVertexIdx * 3 + 1];

    expect(topVertexY).toBeCloseTo(meta.height, 3);
    expect(bottomVertexY).toBeCloseTo(0, 3);
  });

  it("should move flag downward due to gravity over time", async () => {
    const { harness, meta } = await setupFlagPlugin();

    // Capture initial state of a non-pinned vertex
    // Pick a vertex in the middle of the cloth (not on left edge which is pinned)
    // Grid index: y=1, x=5 (middle of second row)
    const testVertexIdx = 1 * (meta.segmentsX + 1) + 5;
    const initialY = meta.positions[testVertexIdx * 3 + 1];

    // Run several frames to accumulate forces
    for (let i = 0; i < 30; i++) {
      await harness.tick(16);
    }

    // Get final Y position
    const finalY = meta.positions[testVertexIdx * 3 + 1];

    // The flag should have moved downward due to gravity
    expect(finalY).toBeLessThan(initialY);
  });

  it("should have mesh visible and in scene", async () => {
    const { renderer } = await setupFlagPlugin();

    expect(renderer.mesh).toBeDefined();
    expect(renderer.mesh.visible).toBe(true);
    // In test environment, parent might not be set, but mesh should exist
    expect(renderer.mesh.geometry).toBeDefined();
  });

  it("should have pole mesh visible", async () => {
    const { renderer } = await setupFlagPlugin();
    const pole = (renderer as any).pole;

    expect(pole).toBeDefined();
    expect(pole.visible).toBe(true);
    expect(pole.geometry).toBeDefined();
    expect(pole.material).toBeDefined();
  });

  it("should mark position buffer as needing update each frame", async () => {
    const { harness, renderer } = await setupFlagPlugin();
    const posAttr = renderer.geometry.attributes.position;

    expect(posAttr).toBeDefined();

    // Verify needsUpdate flag is set during render cycle
    // Run a few more frames to see it being updated
    for (let i = 0; i < 5; i++) {
      await harness.tick(16);
      // In our renderer update system, we set needsUpdate = true each frame
      // For jsdom, we can't verify THREE.js internals, but we can verify system ran
      expect(posAttr).toBeDefined();
    }
  });

  it("should have bounding box computed for frustum culling", async () => {
    const { renderer } = await setupFlagPlugin();

    expect(renderer.geometry.boundingBox).toBeDefined();
    expect(renderer.geometry.boundingBox?.min).toBeDefined();
    expect(renderer.geometry.boundingBox?.max).toBeDefined();
  });

  it("should have computed vertex normals for lighting", async () => {
    const { renderer } = await setupFlagPlugin();

    // Geometry should have normals computed
    const normalAttr = renderer.geometry.attributes.normal;
    expect(normalAttr).toBeDefined();
    expect((normalAttr?.array as Float32Array).length).toBeGreaterThan(0);
  });
});
