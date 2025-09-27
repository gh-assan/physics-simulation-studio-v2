import {
  countInfrastructure,
  setupResetTestEnvironment,
} from "../helpers/resetTestUtils";

/**
 * Safe Scene Reset Spec (expected FAIL initially):
 * After calling resetScene (future SafeSceneReset service), infrastructure objects like lights & grid helper remain.
 * We approximate by checking that scene still contains at least one AmbientLight, one DirectionalLight, and a GridHelper.
 */

describe("Studio Safe Scene Reset (expected FAIL until infrastructure preserved)", () => {
  let studio: any;
  let sceneChildren: any[];

  beforeEach(async () => {
    const env = await setupResetTestEnvironment("safe");
    studio = env.studio;
    sceneChildren = env.sceneChildren;
  });

  it("resetScene preserves infrastructure objects", () => {
    // Act
    studio.resetScene();
    const infraCount = countInfrastructure(sceneChildren);
    // Expected to be 3 lights/helpers retained
    expect(infraCount).toBeGreaterThanOrEqual(3);
  });
});
