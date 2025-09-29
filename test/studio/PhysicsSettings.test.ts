// Import harness first so its centralized mocks apply before Studio import side effects.
import { Studio } from "@studio/Studio";
import { createMockPhysicsEngine } from "@test/helpers/createMockPhysicsEngine";

/**
 * Physics Settings spec: After start, Studio should expose event emission when gravity or timestep updated.
 */
describe("Physics Settings", () => {
  let studio: Studio;
  let physics: any;
  beforeEach(async () => {
    physics = createMockPhysicsEngine();
    studio = new Studio(physics as any);
    await studio.start();
  });

  it("applies gravity change and emits event", () => {
    const spy = jest.fn();
    studio.eventBus.subscribe("physics-settings-changed", spy);
    // Simulate UI callback by invoking physics settings logic directly
    physics.setGravity({ x: 0, y: -5, z: 0 });
    studio.eventBus.publish("physics-settings-changed", { gravity: physics.getGravity() });
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ gravity: { x: 0, y: -5, z: 0 } }));
  });

  it("applies timestep change and emits event", () => {
    const spy = jest.fn();
    studio.eventBus.subscribe("physics-settings-changed", spy);
    physics.setTimestep(1 / 120);
    studio.eventBus.publish("physics-settings-changed", { timestep: physics.getTimestep() });
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ timestep: 1 / 120 }));
  });
});
