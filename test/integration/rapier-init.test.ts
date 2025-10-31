/**
 * Integration test to diagnose RAPIER initialization issue
 * This test will catch the actual error that's breaking the runtime
 */

import { PhysicsEngineAdapter } from "@plugins/rigid-body/PhysicsEngineAdapter";

describe("RAPIER Integration Test - Diagnose Init Issue", () => {
  it("should initialize RAPIER and create World successfully", async () => {
    const adapter = new PhysicsEngineAdapter();

    // This will throw the actual error we need to see
    await adapter.init();

    // If we get here, initialization worked
    expect(adapter.getWorldHandle()).toBeDefined();
    expect(adapter.getWorldHandle()).not.toBeNull();
  }, 30000); // 30 second timeout for WASM initialization

  it("should accept gravity vector object", async () => {
    const RAPIER = await import("@dimforge/rapier3d-compat");
    await RAPIER.default.init();

    const gravity = { x: 0.0, y: -9.81, z: 0.0 };

    // Try the actual constructor call that's failing
    const world = new RAPIER.default.World(gravity);

    expect(world).toBeDefined();
  }, 30000);
});
