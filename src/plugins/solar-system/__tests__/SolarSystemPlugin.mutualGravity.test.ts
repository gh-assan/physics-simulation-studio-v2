import { World } from "@core/World";
import { SolarSystemPlugin } from "@plugins/solar-system";
import { runSlow } from "@test/helpers/slowTest";

(runSlow ? describe : describe.skip)("SolarSystemPlugin - Mutual Gravity Toggle (Phase 2)", () => {
  (runSlow ? it : it.skip)("toggles mutualGravity via control panel and reinitializes physics", () => {
    const world = new World();
    const plugin = new SolarSystemPlugin();

    // Register with services (collecting providers)
    const controlPanelProviders: any[] = [];
    plugin.registerWithServices({
      world,
      logger: { info: jest.fn(), warn: jest.fn() },
      controlPanelProviders,
      studio: {} as any,
    } as any);

    // Expect provider present and includes physics settings group
    expect(controlPanelProviders.length).toBeGreaterThan(0);
    const provider = controlPanelProviders[0];
    const groups = provider.getParameterGroups?.() || [];
    const groupIds = groups.map((g: any) => g.id);
    expect(groupIds).toContain("physicsSettings");

    // Create solar system entities via activation action
    const activationGroup = groups.find((g: any) => g.id === "activation");
    const createAction = activationGroup.actions.find((a: any) => a.id === "createSolarSystem");
    expect(createAction).toBeDefined();
    createAction.handler?.({});

    // Grab systems and find physics system
    const systems = plugin.getSystems();
    const physicsSystem: any = systems.find((s) => s.constructor.name === "SolarSystemPhysicsSystem");

    // Step with default settings (mutualGravity default true): Sun should move over time
    physicsSystem.execute([], 86_400_000); // 1 day in ms (timeScale applies inside)
    const debug1 = plugin.getDebugInfo();
    const sun1 = debug1?.bodies?.find((b: any) => b.name === "sun");
    const sunX1 = sun1?.position?.x;

    physicsSystem.execute([], 86_400_000);
    const debug2 = plugin.getDebugInfo();
    const sun2 = debug2?.bodies?.find((b: any) => b.name === "sun");
    const sunX2 = sun2?.position?.x;
    expect(sunX2).not.toBe(sunX1); // movement expected with mutual gravity

    // Toggle mutualGravity off (central-mass mode) and step again
    provider.updateParameter?.("physicsSettings", "mutualGravity", false);

    const debug3 = plugin.getDebugInfo();
    const sun3 = debug3?.bodies?.find((b: any) => b.name === "sun");
    const sunX3Before = sun3?.position?.x;

    physicsSystem.execute([], 86_400_000);
    const debug4 = plugin.getDebugInfo();
    const sun4 = debug4?.bodies?.find((b: any) => b.name === "sun");
    const sunX4After = sun4?.position?.x;

    // With mutualGravity disabled, sun should stop moving (remain approximately constant)
    expect(sunX4After).toBe(sunX3Before);
  });
});
