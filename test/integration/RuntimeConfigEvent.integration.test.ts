import { Studio } from "@studio/Studio";

// NOTE: This test validates Task25 runtime abstraction changes:
// 1. Control panel parameter update emits new generic 'runtime-config-changed'
// 2. Legacy 'physics-settings-changed' still emitted for transitional compatibility
// 3. External renderer registration API does not throw

// We rely on existing rigid body plugin registration (static descriptors) and its control panel provider.

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

describe("Runtime Config Event Emission (Task25)", () => {
  it("emits runtime-config-changed & legacy event when physics parameter changes", async () => {
    const studio = new Studio();
    const runtimeEvents: any[] = [];
    const legacyEvents: any[] = [];
    // runtime-config-changed is newly introduced (not yet in typed union) – cast to any for transitional period
    (studio.eventBus as any).subscribe("runtime-config-changed", (p: any) => runtimeEvents.push(p));
    (studio.eventBus as any).subscribe("physics-settings-changed", (p: any) => legacyEvents.push(p));

    await studio.start();

    // Find the rigid body plugin's provider by invoking getControlPanelState mutation indirectly.
    // We simulate a parameter change using UIManager internal state approach: directly call provider.updateParameter.
    // Access plugin instances through registry (may throw if plugin not yet ready).
    const plugins = studio.pluginRegistry.getPlugins();
    // Find RigidBodyPlugin specifically (it emits both runtime-config-changed and physics-settings-changed)
    const rb = plugins.find((p: any) => p.getName?.() === "Rigid Body Plugin" && p.getControlPanelProvider?.());
    expect(rb).toBeTruthy();
    const provider = rb && rb.getControlPanelProvider ? rb.getControlPanelProvider() : undefined;
    expect(provider).toBeTruthy();

    // Trigger a gravityX parameter update
    provider!.updateParameter?.("physicsSettings", "gravityX", 3.14);

    // Allow microtask flush for event bus publish
    await wait(5);

    expect(runtimeEvents.length).toBeGreaterThan(0);
    expect(legacyEvents.length).toBeGreaterThan(0);
    const lastRuntime = runtimeEvents[runtimeEvents.length - 1];
    expect(lastRuntime).toMatchObject({ groupId: "physicsSettings", parameterId: "gravityX", value: 3.14 });
  });

  it("supports external renderer registration without errors", async () => {
    const studio = new Studio();
    await studio.start();
    const dummyRenderer = {
      render: () => {
        /* noop */
      },
    };
    expect(() => studio.registerExternalRenderer(dummyRenderer)).not.toThrow();
  });
});
