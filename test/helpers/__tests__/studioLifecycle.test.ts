// Intentionally import the (yet-to-be implemented) helpers – tests should fail first (TDD)
import { createMockEntityService, withStartedStudio } from "../studioLifecycle";
import { createTestStudio } from "../studioTestHarness";

describe("studioLifecycle helpers", () => {
  test("withStartedStudio provides a started studio and returns callback result", async () => {
    const result = await withStartedStudio(async (studio, ctx) => {
      // physics mocked as initialized in test harness
      expect(studio.physics?.isInitialized()).toBe(true);
      // render orchestrator mock exposed
      expect(ctx.renderOrchestrator.update).toBeDefined();
      return 42;
    });
    expect(result).toBe(42);
  });

  test("createMockEntityService can create an entity with required components", async () => {
    const { studio } = await createTestStudio();
    const svc = createMockEntityService();
    (studio.ui as any).setEntityCreationService?.(svc);
    const entity = (studio.ui as any).createPhysicsObject({
      shape: "cube",
      size: { x: 1, y: 1, z: 1 },
      mass: 1,
      friction: 0.5,
      restitution: 0.1,
      position: { x: 0, y: 0.5, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      world: studio.world,
    });
    expect(entity).toBeDefined();
    // world mock should have recorded entity addition
    expect(studio.world.addEntity).toHaveBeenCalled();
  });
});
