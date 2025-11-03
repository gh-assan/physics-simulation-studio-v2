import { countInfrastructure, countMeshes, setupResetTestEnvironment } from "../helpers/resetTestUtils";

/**
 * Scene Reset Idempotency & Infrastructure Retention Test
 * Ensures that calling resetScene() multiple times:
 *  - Does not duplicate infrastructure objects (AmbientLight, DirectionalLight, GridHelper)
 *  - Removes dynamic meshes each time (we simulate by creating physics objects via UI API + direct graphics call)
 *  - Keeps counts stable across resets
 */

describe("Studio.resetScene idempotency", () => {
  let studio: any;
  let rendering: any;
  let sceneChildren: any[];

  beforeEach(async () => {
    const env = await setupResetTestEnvironment("idempotency");
    studio = env.studio;
    rendering = env.rendering;
    sceneChildren = env.sceneChildren;
  });

  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it("keeps infrastructure stable and removes meshes across multiple resets", () => {
    // Infrastructure is now managed by InfrastructureService, not ensureInfrastructure callback
    // Prime infrastructure by manually adding it for test purposes
    sceneChildren.push({ type: "AmbientLight" }, { type: "DirectionalLight" }, { type: "GridHelper" });

    const infraAfterFirst = countInfrastructure(sceneChildren);
    expect(infraAfterFirst).toBe(3); // baseline expectation

    // Add some dynamic meshes via rendering.registry.create
    rendering.registry.create({ id: "e1" });
    rendering.registry.create({ id: "e2" });
    rendering.registry.create({ id: "e3" });
    expect(countMeshes(sceneChildren)).toBe(3);

    // Reset should remove meshes but not infrastructure
    studio.resetScene();
    expect(countInfrastructure(sceneChildren)).toBe(infraAfterFirst);
    expect(countMeshes(sceneChildren)).toBe(0);

    // Add more meshes
    rendering.registry.create({ id: "e4" });
    rendering.registry.create({ id: "e5" });
    expect(countMeshes(sceneChildren)).toBe(2);

    // Third reset still stable infra, meshes cleared
    studio.resetScene();
    expect(countInfrastructure(sceneChildren)).toBe(infraAfterFirst);
    expect(countMeshes(sceneChildren)).toBe(0);

    // Idempotency: subsequent resets do not change infra count
    studio.resetScene();
    studio.resetScene();
    expect(countInfrastructure(sceneChildren)).toBe(infraAfterFirst);
  });
});
