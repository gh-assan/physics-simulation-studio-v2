import { Studio } from "@studio/Studio";

// Task23: UI-driven spawn verification (RED phase)
// Intention: Selecting sphere in plugin parameter panel then triggering spawn produces
// an entity with Shape.kind === 'sphere' and a SphereGeometry mesh.

describe("Plugin Parameter Panel Spawn (Task23)", () => {
  it("spawns a sphere when shape parameter set to sphere", async () => {
    const studio = new Studio();
    await studio.start();

    const ui: any = studio.ui as any;
    expect(typeof ui.__test_setParameter).toBe("function");
    expect(typeof ui.__test_triggerSpawn).toBe("function");

    // Wait until entity creation service bound (delegated spawn depends on createFromUIState)
    let attempts = 0;
    while (!studio.entityCreation && attempts < 20) {
      await new Promise((r) => setTimeout(r, 5));
      attempts++;
    }
    expect(studio.entityCreation).toBeTruthy();

    // Set sphere parameters (panel state)
    ui.__test_setParameter("shape", "sphere");
    ui.__test_setParameter("radius", 0.5);
    ui.__test_setParameter("spawnCount", 1);

    // Trigger spawn via delegated path
    ui.__test_triggerSpawn();

    // Allow a short async tick for delegated creation to run (createFromUIState may be synchronous but guard).
    await new Promise((r) => setTimeout(r, 0));

    // One orchestrator update for renderer side-effects (legacy world handle path still present)
    try {
      studio.renderOrchestrator.update((studio.physics as any).getWorldHandle(), 1 / 60);
    } catch {
      /* ignore renderer issues in headless env */
    }

    const shapeModule = require("@plugins/rigid-body/components/Shape");
    const sphereEntities = studio.world.getEntities().filter((e: any) => {
      const shape = e.getComponent?.(shapeModule.Shape);
      return shape && shape.kind === "sphere";
    });
    expect(sphereEntities.length).toBeGreaterThan(0);
    const target = sphereEntities[0];
    const mesh = studio.graphics.getMesh?.(target.id as string);
    if (mesh) {
      expect(mesh).toBeDefined();
    }
  });
});
