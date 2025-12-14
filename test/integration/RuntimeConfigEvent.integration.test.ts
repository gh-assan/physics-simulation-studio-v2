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

    // Make deterministic: explicitly pick the Rigid Body plugin (other plugins may also expose a provider).
    const plugins = studio.pluginRegistry.getPlugins();
    const rb = plugins.find((p: any) => p.getName?.().includes("Rigid Body"));
    expect(rb).toBeTruthy();

    // Activate it so its control-panel-driven runtime changes are applied in the expected context.
    studio.eventBus.publish("plugin-changed" as any, { pluginName: (rb as any).getName?.() });
    await Promise.resolve();

    const provider = (rb as any).getControlPanelProvider ? (rb as any).getControlPanelProvider() : undefined;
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
