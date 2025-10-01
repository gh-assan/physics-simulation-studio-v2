import { Studio } from "@studio/Studio";
import "../helpers/studioTestHarness";
import { createTestStudio } from "../helpers/studioTestHarness";

/**
 * Scene Interaction spec:
 * - Expect ability to select an entity by id and emit event 'runtime-entity-selected' with { id }
 * - Expect ability to reset scene which clears world entities and removes meshes, emitting 'runtime-scene-reset'
 */
describe("Scene Interaction", () => {
  let studio: Studio;
  let graphicsMock: any;
  let scene: any;

  beforeEach(async () => {
    scene = {
      children: [{ name: "mesh-1" }, { name: "mesh-2" }],
      remove: jest.fn(),
    };
    const harness = await createTestStudio();
    studio = harness.studio;
    graphicsMock = harness.graphics;
    graphicsMock.getScene.mockReturnValue(scene);
  });

  it("selects an entity and emits event", () => {
    const spy = jest.fn();
    studio.eventBus.subscribe("runtime-entity-selected", spy);
    // Call public method to select entity
    studio.selectEntity("entity-123");
    expect(spy).toHaveBeenCalledWith({ id: "entity-123" });
  });

  it("resets the scene removing meshes and emitting event", () => {
    const spy = jest.fn();
    studio.eventBus.subscribe("runtime-scene-reset", spy);
    studio.resetScene();
    expect(scene.remove).toHaveBeenCalledTimes(2); // removed both meshes
    expect(spy).toHaveBeenCalled();
  });
});
