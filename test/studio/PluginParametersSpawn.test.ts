import { Studio } from "@studio/Studio";

// Task24 final: provider-driven spawn verification.
// Using control panel provider's physics group spawn action instead of legacy UIManager hooks.

describe("Control Panel Provider Spawn (Task24)", () => {
  it("spawns a sphere when provider physics params set to sphere and spawn action invoked", async () => {
    const studio = new Studio();
    await studio.start();

    // Access provider via plugin registry
    const plugins = (studio as any).pluginRegistry.getPlugins();
    const rb = plugins.find((p: any) => p.getName?.().includes("Rigid"));
    const provider = rb?.getControlPanelProvider?.();
    expect(provider).toBeTruthy();
    const groups = provider.getParameterGroups?.();
    const spawnGroup = groups.find((g: any) => g.id === "spawn");
    expect(spawnGroup).toBeTruthy();

    // Simulate user editing pane: use new test hook to mutate control panel state
    (studio.ui as any).__test_setControlPanelValue("spawn", "shape", "sphere");
    (studio.ui as any).__test_setControlPanelValue("spawn", "spawnCount", 1);
    (studio.ui as any).__test_setControlPanelValue("spawn", "radius", 0.35);

    const spawnAction = spawnGroup.actions.find((a: any) => a.id === "spawn");
    expect(spawnAction).toBeTruthy();
    spawnAction.handler({ shape: "sphere", spawnCount: 1, radius: 0.35 });

    await new Promise((r) => setTimeout(r, 0));

    const shapeModule = require("@plugins/rigid-body/components/Shape");
    const sphereEntities = studio.world.getEntities().filter((e: any) => {
      const shape = e.getComponent?.(shapeModule.Shape);
      return shape && shape.kind === "sphere";
    });
    expect(sphereEntities.length).toBeGreaterThan(0);
  });
});
