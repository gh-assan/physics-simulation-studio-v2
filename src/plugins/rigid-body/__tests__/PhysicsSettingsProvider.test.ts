import { Studio } from "@studio/Studio";

/**
 * Integration test (plugin scope): ensures the rigid-body plugin's control panel provider
 * exposes the physicsSettings group and that updates propagate to the underlying physics engine.
 */

describe("RigidBodyPlugin physicsSettings provider integration", () => {
  it("updates full gravity vector (X,Y,Z) and timestep via provider group", async () => {
    const studio = new Studio();
    await studio.start();

    const plugins = (studio as any).pluginRegistry.getPlugins();
    const rb = plugins.find((p: any) => p.getName?.().includes("Rigid"));
    expect(rb).toBeTruthy();
    const provider = rb.getControlPanelProvider?.();
    expect(provider).toBeTruthy();
    const groups = provider.getParameterGroups?.() || [];
    const settingsGroup = groups.find((g: any) => g.id === "physicsSettings");
    expect(settingsGroup).toBeTruthy();

    expect(studio.physics).toBeTruthy(); // Physics should be auto-loaded after start
    const initialGravity = studio.physics!.getGravity();
    const initialTimestep = studio.physics!.getTimestep();

    provider.updateParameter?.("physicsSettings", "gravityX", initialGravity.x + 1);
    provider.updateParameter?.("physicsSettings", "gravityY", initialGravity.y - 1);
    provider.updateParameter?.("physicsSettings", "gravityZ", initialGravity.z + 2);
    provider.updateParameter?.("physicsSettings", "timestep", initialTimestep * 0.5);

    const updatedGravity = studio.physics!.getGravity();
    const updatedTimestep = studio.physics!.getTimestep();

    expect(updatedGravity.x).toBeCloseTo(initialGravity.x + 1, 5);
    expect(updatedGravity.y).toBeCloseTo(initialGravity.y - 1, 5);
    expect(updatedGravity.z).toBeCloseTo(initialGravity.z + 2, 5);
    expect(updatedTimestep).toBeCloseTo(initialTimestep * 0.5, 5);
  });
});
