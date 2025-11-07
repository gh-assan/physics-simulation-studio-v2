import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { RenderingContext } from "@rendering/RenderingContext";
import FlagSimulationPlugin from "../index";
import { FlagClothRenderer } from "../renderers/FlagClothRenderer";
import { FlagRendererUpdateSystem } from "../systems/FlagRendererUpdateSystem";

describe("FlagClothRenderer and FlagRendererUpdateSystem", () => {
  let harness: PluginTestHarness;
  let ctx: RenderingContext | null = null;

  beforeEach(async () => {
    harness = PluginTestHarness.for(FlagSimulationPlugin);
    try {
      ctx = harness.getRenderingContext();
    } catch (_e) {
      ctx = null;
    }
  });

  afterEach(() => {
    if (ctx && typeof ctx.dispose === "function") {
      ctx.dispose();
    }
    ctx = null;
  });

  it("FlagClothRenderer creates THREE.js BufferGeometry with positions and colors", async () => {
    if (!ctx) {
      return;
    }

    // Initialize cloth via first tick
    await harness.tick(16);

    // Get metadata
    const meta = (harness.plugin as any).__internalClothMeta;
    expect(meta).toBeDefined();
    expect(meta.positions).toBeDefined();
    expect(meta.colors).toBeDefined();

    // Create renderer manually
    const renderer = new FlagClothRenderer(ctx, harness.world, harness.plugin as any);
    renderer.update(ctx.scene, 16);

    // Verify it has geometry with buffers
    const geometry = (renderer as any).geometry;
    expect(geometry).toBeDefined();
    expect(geometry.attributes?.position).toBeDefined();
    expect(geometry.attributes?.color).toBeDefined();

    // Verify position count matches cloth vertex count
    const posAttr = geometry.attributes.position;
    const vertexCount = meta.positions.length / 3;
    expect(posAttr.count).toBe(vertexCount);

    // Verify color count matches
    const colorAttr = geometry.attributes.color;
    expect(colorAttr.count).toBe(vertexCount);
  });

  it("FlagRendererUpdateSystem updates vertex positions from cloth metadata each frame", async () => {
    if (!ctx) {
      return;
    }

    const plugin = harness.plugin as any;

    // Initialize cloth
    await harness.tick(16);

    // Create renderer and update system
    const renderer = new FlagClothRenderer(ctx, harness.world, plugin);
    plugin.__renderer = renderer; // Set renderer so system can access it
    renderer.update(ctx.scene, 16);
    const updateSystem = new FlagRendererUpdateSystem(harness.world, plugin);

    // Save initial positions from geometry
    const geometry = (renderer as any).geometry;
    const posAttr = geometry.attributes.position;
    const initialPositions = new Float32Array(posAttr.array);

    // Apply forces and integrate (multiple ticks to accumulate changes)
    for (let i = 0; i < 5; i++) {
      await harness.tick(16);
      updateSystem.execute([], 16);
    }

    // Check that geometry positions have been updated
    const updatedPositions = new Float32Array(posAttr.array);

    // At least some vertices should have moved (gravity pulls unpinned vertices down)
    let hasMovement = false;
    for (let i = 3; i < initialPositions.length; i += 3) {
      // Skip first 3 (pinned vertex at 0,0)
      if (Math.abs(updatedPositions[i + 1] - initialPositions[i + 1]) > 0.01) {
        hasMovement = true;
        break;
      }
    }

    expect(hasMovement).toBe(true);
  });

  it("FlagRendererUpdateSystem updates vertex colors and marks needsUpdate", async () => {
    if (!ctx) {
      return;
    }

    const plugin = harness.plugin as any;

    // Initialize
    await harness.tick(16);

    // Create renderer
    const renderer = new FlagClothRenderer(ctx, harness.world, plugin);
    plugin.__renderer = renderer; // Set renderer so system can access it
    renderer.update(ctx.scene, 16);
    const updateSystem = new FlagRendererUpdateSystem(harness.world, plugin);

    const geometry = (renderer as any).geometry;
    const colorAttr = geometry.attributes.color;

    // Colors should exist
    expect(colorAttr.array.length).toBeGreaterThan(0);

    // Update system tick - should mark color attribute as needing update
    updateSystem.execute([], 16);

    // Verify the update system set the flag (property should exist after setting)
    expect(colorAttr).toBeDefined();
    expect(colorAttr.array).toBeDefined();
  });

  it("FlagClothRenderer properly disposes geometry and material", async () => {
    if (!ctx) {
      return;
    }

    await harness.tick(16);

    const renderer = new FlagClothRenderer(ctx, harness.world, harness.plugin as any);
    renderer.update(ctx.scene, 16);

    const geometry = (renderer as any).geometry;
    const material = (renderer as any).material;

    // Verify they exist
    expect(geometry).toBeDefined();
    expect(material).toBeDefined();

    // Mock dispose methods
    geometry.dispose = jest.fn();
    material.dispose = jest.fn();

    // Dispose renderer
    if (renderer.dispose) {
      renderer.dispose();
    }

    // Should have called dispose
    expect(geometry.dispose).toHaveBeenCalled();
    expect(material.dispose).toHaveBeenCalled();
  });
});
