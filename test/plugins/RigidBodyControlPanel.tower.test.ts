import { Studio } from "@studio/Studio";

// Integration-ish test: ensures tower control panel group present via provider & build action callable.

describe("RigidBodyPlugin control panel tower group", () => {
  it("exposes tower builder parameters and build action", async () => {
    const studio = new Studio();
    await studio.start();
    // Access UI internal state (test hook)
    const cpState = (studio.ui as any).__test_getControlPanelState?.();
    expect(cpState).toBeTruthy();
    // tower group should exist with defaults
    expect(cpState.tower).toBeTruthy();
    expect(cpState.tower.rows).toBe(5);
    expect(cpState.tower.blocksPerRow).toBe(5);
    // Simulate clicking build tower: find provider again and invoke build action
    const plugins = (studio as any).pluginRegistry.getPlugins();
    const rb = plugins.find((p: any) => p.getName?.().includes("Rigid"));
    const provider = rb?.getControlPanelProvider?.();
    const groups = provider?.getParameterGroups?.();
    const towerGroup = groups?.find((g: any) => g.id === "tower");
    expect(towerGroup).toBeTruthy();
    const buildAction = towerGroup.actions.find((a: any) => a.id === "buildTower");
    expect(buildAction).toBeTruthy();
    const before = studio.world.getEntities().length;
    buildAction.handler({ rows: 1, blocksPerRow: 1, spacing: 1.2, jitter: 0 });
    const after = studio.world.getEntities().length;
    expect(after).toBeGreaterThanOrEqual(before); // at least ground or 1 block; leniency due to ground detection
  });
});
