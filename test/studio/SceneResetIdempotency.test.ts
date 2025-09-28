import {
  countInfrastructure,
  countMeshes,
  setupResetTestEnvironment,
} from "../helpers/resetTestUtils";

/**
 * Scene Reset Idempotency & Infrastructure Retention Test
 * Ensures that calling resetScene() multiple times:
 *  - Does not duplicate infrastructure objects (AmbientLight, DirectionalLight, GridHelper)
 *  - Removes dynamic meshes each time (we simulate by creating physics objects via UI API + direct graphics call)
 *  - Keeps counts stable across resets
 */

describe("Studio.resetScene idempotency", () => {
  let studio: any;
  let graphics: any;
  let sceneChildren: any[];

  beforeEach(async () => {
    const env = await setupResetTestEnvironment("idempotency");
    studio = env.studio;
    graphics = env.graphics;
    sceneChildren = env.sceneChildren;
  });

  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it("keeps infrastructure stable and removes meshes across multiple resets", () => {
    // Prime infrastructure
    studio.resetScene();
    const infraAfterFirst = countInfrastructure(sceneChildren);
    expect(infraAfterFirst).toBe(3); // baseline expectation

    // Add some dynamic meshes via graphics + pretend UI physics entities
    graphics.createPhysicsObject("e1");
    graphics.createPhysicsObject("e2");
    graphics.createPhysicsObject("e3");
    expect(countMeshes(sceneChildren)).toBe(3);

    // Second reset should remove meshes but not duplicate infra
    studio.resetScene();
    expect(countInfrastructure(sceneChildren)).toBe(infraAfterFirst);
    expect(countMeshes(sceneChildren)).toBe(0);

    // Add more meshes
    graphics.createPhysicsObject("e4");
    graphics.createPhysicsObject("e5");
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
