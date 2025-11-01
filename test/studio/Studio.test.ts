import { Studio } from "@studio/Studio";
import { createMockPhysicsEngine } from "@test/helpers/createMockPhysicsEngine";

// Mock the core modules to avoid initialization issues in tests (graphics only now)
jest.mock("@core/GraphicsManager");

describe("Studio Basic", () => {
  it("starts without throwing and initializes physics", async () => {
    const physics = createMockPhysicsEngine();
    const studio = new Studio(physics as any);
    await studio.start();
    expect(physics.init).toHaveBeenCalled();
    // Note: Studio doesn't call getGravity() during startup (Phase 5)
  });

  it("maintains runtime-agnostic interface (Task 25)", () => {
    const studio = new Studio();
    // Studio should be constructible without physics engine (runtime-agnostic)
    expect(studio.physics).toBeUndefined();
    expect(studio).toBeInstanceOf(Studio);
  });
});
