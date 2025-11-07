import { createFlagControlPanelProvider } from "../FlagControlPanelProvider";

describe("FlagControlPanelProvider", () => {
  it("provides control panel with expected parameter groups", () => {
    const provider = createFlagControlPanelProvider(
      () => undefined,
      () => undefined
    );

    expect(provider).toBeDefined();
    expect(provider.providerId).toBe("flag-simulation-provider");

    const groups = provider.getParameterGroups();
    expect(groups).toHaveLength(7);

    // Verify group IDs
    const groupIds = groups.map((g: any) => g.id);
    expect(groupIds).toContain("physics");
    expect(groupIds).toContain("material");
    expect(groupIds).toContain("constraints");
    expect(groupIds).toContain("wind");
    expect(groupIds).toContain("visualization");
    expect(groupIds).toContain("scenarios");
    expect(groupIds).toContain("activation");
  });

  it("includes Start Simulation button in activation group", () => {
    let createCalled = false;

    const provider = createFlagControlPanelProvider(
      () => undefined,
      () => {
        createCalled = true;
      }
    );

    const groups = provider.getParameterGroups();
    const activationGroup = groups.find((g: any) => g.id === "activation");

    expect(activationGroup).toBeDefined();
    expect(activationGroup!.actions).toHaveLength(1);

    const startAction = activationGroup!.actions[0];
    expect(startAction.id).toBe("start");
    expect(startAction.label).toBe("Start Simulation");

    // Trigger the action
    startAction.handler({});
    expect(createCalled).toBe(true);
  });

  it("physics group contains gravity scale and integrator parameters", () => {
    const provider = createFlagControlPanelProvider(
      () => undefined,
      () => undefined
    );
    const groups = provider.getParameterGroups();
    const physicsGroup = groups.find((g: any) => g.id === "physics");

    expect(physicsGroup).toBeDefined();
    expect(physicsGroup!.schema).toHaveLength(2);

    const paramIds = physicsGroup!.schema.map((p: any) => p.id);
    expect(paramIds).toContain("gravityScale");
    expect(paramIds).toContain("integrator");

    // Verify integrator options
    const integratorParam = physicsGroup!.schema.find((p: any) => p.id === "integrator");
    expect(integratorParam).toBeDefined();
    const opts = (integratorParam as any)?.options ?? [];
    expect(opts).toHaveLength(2);
    expect(opts.map((o: any) => o.value)).toContain("semi-implicit");
    expect(opts.map((o: any) => o.value)).toContain("verlet");
  });

  it("material group contains damping parameter", () => {
    const provider = createFlagControlPanelProvider(
      () => undefined,
      () => undefined
    );
    const groups = provider.getParameterGroups();
    const materialGroup = groups.find((g: any) => g.id === "material");

    expect(materialGroup).toBeDefined();
    expect(materialGroup!.schema).toHaveLength(1);
    expect(materialGroup!.schema[0].id).toBe("damping");
    expect(materialGroup!.schema[0].type).toBe("number");
  });

  it("constraints group contains stiffness and iteration parameters", () => {
    const provider = createFlagControlPanelProvider(
      () => undefined,
      () => undefined
    );
    const groups = provider.getParameterGroups();
    const constraintsGroup = groups.find((g: any) => g.id === "constraints");

    expect(constraintsGroup).toBeDefined();
    expect(constraintsGroup!.schema).toHaveLength(4);

    const paramIds = constraintsGroup!.schema.map((p: any) => p.id);
    expect(paramIds).toContain("stiffnessStructural");
    expect(paramIds).toContain("stiffnessShear");
    expect(paramIds).toContain("stiffnessBend");
    expect(paramIds).toContain("iterations");
  });

  it("wind group contains wind speed and variation parameters", () => {
    const provider = createFlagControlPanelProvider(
      () => undefined,
      () => undefined
    );
    const groups = provider.getParameterGroups();
    const windGroup = groups.find((g: any) => g.id === "wind");

    expect(windGroup).toBeDefined();
    expect(windGroup!.schema).toHaveLength(2);

    const paramIds = windGroup!.schema.map((p: any) => p.id);
    expect(paramIds).toContain("windSpeed");
    expect(paramIds).toContain("windVariation");
  });

  it("visualization group contains stripe mode and normal recompute parameters", () => {
    const provider = createFlagControlPanelProvider(
      () => undefined,
      () => undefined
    );
    const groups = provider.getParameterGroups();
    const visualGroup = groups.find((g: any) => g.id === "visualization");

    expect(visualGroup).toBeDefined();
    expect(visualGroup!.schema).toHaveLength(2);

    const paramIds = visualGroup!.schema.map((p: any) => p.id);
    expect(paramIds).toContain("stripeMode");
    expect(paramIds).toContain("normalRecompute");

    // Verify stripe mode options
    const stripeModeParam = visualGroup!.schema.find((p: any) => p.id === "stripeMode");
    expect(stripeModeParam).toBeDefined();
    const stripOpts = (stripeModeParam as any)?.options ?? [];
    expect(stripOpts).toHaveLength(3);
    expect(stripOpts.map((o: any) => o.value)).toContain("horizontal");
    expect(stripOpts.map((o: any) => o.value)).toContain("vertical");
    expect(stripOpts.map((o: any) => o.value)).toContain("gradient");
  });

  it("includes scenarios group with preset select and apply action", () => {
    const provider = createFlagControlPanelProvider(
      () => undefined,
      () => undefined
    );

    const groups = provider.getParameterGroups();
    const scenarioGroup = groups.find((g: any) => g.id === "scenarios");

    expect(scenarioGroup).toBeDefined();
    expect(scenarioGroup!.title).toBe("Scenarios");

    // Check schema has preset select
    expect(scenarioGroup!.schema).toHaveLength(1);
    const presetParam = scenarioGroup!.schema[0];
    expect(presetParam.id).toBe("preset");
    expect(presetParam.type).toBe("select");
    expect(presetParam.defaultValue).toBe("calm-breeze");

    // Check options include all scenarios
    const opts = (presetParam as any)?.options ?? [];
    expect(opts.length).toBeGreaterThanOrEqual(4);
    expect(opts.map((o: any) => o.value)).toContain("calm-breeze");
    expect(opts.map((o: any) => o.value)).toContain("strong-wind");
    expect(opts.map((o: any) => o.value)).toContain("heavy-fabric");
    expect(opts.map((o: any) => o.value)).toContain("delicate-ripple");

    // Check apply action exists
    expect(scenarioGroup!.actions).toHaveLength(1);
    const applyAction = scenarioGroup!.actions[0];
    expect(applyAction.id).toBe("applyScenario");
    expect(applyAction.label).toBe("Apply Scenario");
  });

  it("calls applyScenario callback when scenario action triggered", () => {
    const scenarioCalls: string[] = [];

    const provider = createFlagControlPanelProvider(
      () => undefined,
      () => undefined,
      (scenarioId: string) => {
        scenarioCalls.push(scenarioId);
      }
    );

    const groups = provider.getParameterGroups();
    const scenarioGroup = groups.find((g: any) => g.id === "scenarios");
    const applyAction = scenarioGroup!.actions[0];

    // Trigger with strong-wind scenario
    applyAction.handler({ preset: "strong-wind" });
    expect(scenarioCalls).toHaveLength(1);
    expect(scenarioCalls[0]).toBe("strong-wind");
  });

  it("calls updateParameter callback when parameter changes", () => {
    const updates: Array<[string, string, unknown]> = [];

    const provider = createFlagControlPanelProvider(
      (groupId: string, parameterId: string, value: unknown) => {
        updates.push([groupId, parameterId, value]);
      },
      () => undefined
    );

    provider.updateParameter("physics", "gravityScale", 2.5);
    expect(updates).toHaveLength(1);
    expect(updates[0]).toEqual(["physics", "gravityScale", 2.5]);

    provider.updateParameter("wind", "windSpeed", 10);
    expect(updates).toHaveLength(2);
    expect(updates[1]).toEqual(["wind", "windSpeed", 10]);
  });

  it("getCurrentParameters returns expected default values", () => {
    const provider = createFlagControlPanelProvider(
      () => undefined,
      () => undefined
    );
    const params = provider.getCurrentParameters();

    expect(params.physics.gravityScale).toBe(1);
    expect(params.physics.integrator).toBe("semi-implicit");
    expect(params.material.damping).toBe(0.02);
    expect(params.constraints.stiffnessStructural).toBe(800);
    expect(params.constraints.stiffnessShear).toBe(600);
    expect(params.constraints.stiffnessBend).toBe(300);
    expect(params.constraints.iterations).toBe(8);
    expect(params.wind.windSpeed).toBe(5);
    expect(params.wind.windVariation).toBe(0.3);
    expect(params.visualization.stripeMode).toBe("horizontal");
    expect(params.visualization.normalRecompute).toBe(true);
  });
});
