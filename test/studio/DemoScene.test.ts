import { Studio } from "@studio/Studio";

/**
 * Demo Scene spec: After starting, a tower builder API should exist (exposed through UI or direct method) that
 * builds rows * blocksPerRow entities and emits 'demo-scene-built' with count.
 */
describe("Demo Scene Tower Builder (buildScene API)", () => {
  it('buildScene("tower") succeeds and returns minimal entity count', async () => {
    const studio = new Studio();
    await studio.start();

    // Activate rigid-body plugin to make scene builder available
    const registry = (studio as any)._pluginRegistry;
    const rigidBodyPlugin = registry.getPlugins().find((p: any) => p.getName() === "rigid-body");
    if (rigidBodyPlugin) {
      studio.eventBus.publish("plugin-changed" as any, { pluginName: rigidBodyPlugin.getName() });
    }

    const result: any = await (studio as any).buildScene("tower", {
      rows: 2,
      blocksPerRow: 3,
      spacing: 1,
      jitter: 0,
    });
    if (!result.success) {
      console.error("buildScene failed:", result.error || result);
    }
    expect(result.success).toBe(true);
    expect(result.entityCount).toBeGreaterThanOrEqual(6);
  });
});
