import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { FlagSimulationPlugin } from "../index";

/**
 * Task 40 Phase 2: Integration System
 *
 * Tests velocity + position integration for cloth.
 * Supports semi-implicit Euler and Verlet integrators.
 * Applies damping to dissipate energy.
 */
describe("FlagIntegrationSystem", () => {
  it("updates positions based on velocities", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    // Initialize cloth
    await harness.tick(16);

    const meta = plugin.__internalClothMeta;
    expect(meta).toBeDefined();

    // Save initial position of a non-pinned vertex
    let testIdx = -1;
    for (let i = 0; i < meta.vertexCount; i++) {
      if (!meta.pinnedIndices.includes(i)) {
        testIdx = i;
        break;
      }
    }

    expect(testIdx).toBeGreaterThanOrEqual(0);

    const initX = meta.positions[testIdx * 3];
    const initY = meta.positions[testIdx * 3 + 1];
    const initZ = meta.positions[testIdx * 3 + 2];

    // Run multiple ticks to accumulate motion
    for (let i = 0; i < 5; i++) {
      await harness.tick(16);
    }

    // Position should have changed (gravity + constraints moved it)
    const finalX = meta.positions[testIdx * 3];
    const finalY = meta.positions[testIdx * 3 + 1];
    const finalZ = meta.positions[testIdx * 3 + 2];

    const dx = finalX - initX;
    const dy = finalY - initY;
    const dz = finalZ - initZ;
    const displacement = Math.sqrt(dx * dx + dy * dy + dz * dz);

    // Should have moved from gravity (downward)
    expect(displacement).toBeGreaterThan(0);
    expect(finalY).toBeLessThan(initY); // Moved down
  });

  it("applies damping to reduce velocity", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);
    const meta = plugin.__internalClothMeta;

    // Manually set a velocity on a vertex
    let testIdx = -1;
    for (let i = 0; i < meta.vertexCount; i++) {
      if (!meta.pinnedIndices.includes(i)) {
        testIdx = i;
        break;
      }
    }

    // Set a high initial velocity
    const testVelX = 10.0;
    const testVelY = 0.0;
    const testVelZ = 0.0;

    meta.velocities[testIdx * 3] = testVelX;
    meta.velocities[testIdx * 3 + 1] = testVelY;
    meta.velocities[testIdx * 3 + 2] = testVelZ;

    // Clear forces to isolate damping effect
    meta.forces.fill(0);

    // Save position
    const _posX0 = meta.positions[testIdx * 3];
    const _posY0 = meta.positions[testIdx * 3 + 1];

    // Run one tick
    await harness.tick(16);

    // Velocity should have been reduced (by damping)
    const newVelX = meta.velocities[testIdx * 3];
    const newVelY = meta.velocities[testIdx * 3 + 1];

    // After damping, velocity magnitude should be less
    const oldMag = Math.sqrt(testVelX * testVelX + testVelY * testVelY);
    const newMag = Math.sqrt(newVelX * newVelX + newVelY * newVelY);

    expect(newMag).toBeLessThan(oldMag);
  });

  it("forces zero velocities for pinned vertices", async () => {
    const harness = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin = harness.plugin as any;

    await harness.tick(16);
    const meta = plugin.__internalClothMeta;

    // Get a pinned vertex
    const pinnedIdx = meta.pinnedIndices[0];
    expect(pinnedIdx).toBeDefined();

    // Save position
    const posX = meta.positions[pinnedIdx * 3];
    const posY = meta.positions[pinnedIdx * 3 + 1];
    const posZ = meta.positions[pinnedIdx * 3 + 2];

    // Run several ticks
    for (let i = 0; i < 5; i++) {
      await harness.tick(16);
    }

    // Pinned vertex should not have moved
    expect(meta.positions[pinnedIdx * 3]).toBe(posX);
    expect(meta.positions[pinnedIdx * 3 + 1]).toBe(posY);
    expect(meta.positions[pinnedIdx * 3 + 2]).toBe(posZ);

    // Pinned vertex should have zero velocity
    expect(meta.velocities[pinnedIdx * 3]).toBe(0);
    expect(meta.velocities[pinnedIdx * 3 + 1]).toBe(0);
    expect(meta.velocities[pinnedIdx * 3 + 2]).toBe(0);
  });

  it("maintains deterministic motion across frames", async () => {
    // Run 1: First simulation
    const harness1 = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin1 = harness1.plugin as any;

    for (let i = 0; i < 3; i++) {
      await harness1.tick(16);
    }

    const positions1 = new Float32Array(plugin1.__internalClothMeta.positions);
    const velocities1 = new Float32Array(plugin1.__internalClothMeta.velocities);

    // Run 2: Identical simulation
    const harness2 = PluginTestHarness.for(FlagSimulationPlugin);
    const plugin2 = harness2.plugin as any;

    for (let i = 0; i < 3; i++) {
      await harness2.tick(16);
    }

    const positions2 = new Float32Array(plugin2.__internalClothMeta.positions);
    const velocities2 = new Float32Array(plugin2.__internalClothMeta.velocities);

    // Verify determinism
    expect(positions1).toEqual(positions2);
    expect(velocities1).toEqual(velocities2);
  });
});
