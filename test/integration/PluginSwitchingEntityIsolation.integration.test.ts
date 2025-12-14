import { describe, expect, it } from "@jest/globals";

/**
 * Regression test for: "Flag sim added, now other sims seem stopped".
 *
 * Most plausible root cause is plugin switching side effects:
 * - The PluginActivationBridge calls `setActive(false)` on the previously selected plugin.
 * - `RigidBodyPlugin.setActive(false)` currently clears ALL ECS entities.
 * - If another simulation (e.g., Solar System) has populated the world, switching away from
 *   rigid-body can inadvertently wipe those entities, making other sims appear "stopped".
 *
 * This test encodes the expected behavior: switching plugins should not delete unrelated
 * entities owned/created by another simulation.
 */

describe("Plugin switching entity isolation (integration)", () => {
  it("does not wipe existing solar-system entities when switching rigid-body -> flag", async () => {
    const studio = new (await import("@studio/Studio")).Studio();
    await studio.start();

    // Prevent background frame loop activity from affecting determinism.
    studio.pause();

    const registry = (studio as any)._pluginRegistry;
    const plugins = registry.getPlugins();

    const solar = plugins.find((p: any) => p.getName?.() === "Solar System Plugin");
    const rigid = plugins.find((p: any) => p.getName?.() === "Rigid Body Plugin");
    const flag = plugins.find((p: any) => p.getName?.() === "Flag Simulation Plugin");

    expect(solar).toBeDefined();
    expect(rigid).toBeDefined();
    expect(flag).toBeDefined();

    // Create solar-system entities via the plugin's control panel action.
    const solarProvider = solar.getControlPanelProvider?.();
    expect(solarProvider).toBeDefined();

    const solarGroups = solarProvider.getParameterGroups?.() || [];
    const activationGroup = solarGroups.find((g: any) => g.id === "activation");
    const createAction = activationGroup?.actions?.find((a: any) => a.id === "createSolarSystem");

    expect(createAction).toBeDefined();

    createAction.handler({});

    const createdCount = studio.world.getEntities().length;
    expect(createdCount).toBeGreaterThan(0);

    // Select rigid-body (becomes currentActive inside the activation bridge).
    studio.eventBus.publish("plugin-changed" as any, { pluginName: rigid.getName() });
    await new Promise((r) => setTimeout(r, 10));

    // Switch to flag (deactivates rigid-body). This must NOT clear solar entities.
    studio.eventBus.publish("plugin-changed" as any, { pluginName: flag.getName() });
    await new Promise((r) => setTimeout(r, 10));

    const afterSwitchCount = studio.world.getEntities().length;

    // Expected behavior: solar entities remain present after switching.
    // This fails today because rigid-body deactivation clears the entire world.
    expect(afterSwitchCount).toBeGreaterThanOrEqual(createdCount);

    studio.pause();
  });
});
