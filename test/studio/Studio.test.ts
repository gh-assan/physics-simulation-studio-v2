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
    expect(physics.getGravity).toHaveBeenCalled();
  });
});
