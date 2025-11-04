import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { RigidBodyPlugin } from "@plugins/rigid-body/index";

/**
 * Task 38: Migrated to use PluginTestHarness
 * Verifies new service-bag registration path delegates to unified setup
 */
describe("RigidBodyPlugin.registerWithServices", () => {
  it("registers systems via service bag path", () => {
    const harness = PluginTestHarness.for(RigidBodyPlugin);

    harness.expectSystemRegistered("ForceApplicationSystem");
    harness.expectSystemRegistered("PhysicsSystem");
    harness.expectSystemRegistered("RigidBodyDebugSystem");
    harness.expectSystemRegistered("MetricsSamplerSystem");
    harness.expectSystemRegistered("InputSystem");
  });
});
