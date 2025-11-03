import { setupInteractionStudio } from "../helpers/interactionTestUtils";

/**
 * Mouse Picking Spec:
 * - When user clicks at screen coords corresponding to a mesh, studio publishes 'runtime-entity-selected' and highlights that entity.
 * - If click hits nothing, selection cleared and highlight removed.
 * Uses setupInteractionStudio which provides controlled raycast mocking.
 */

describe("Mouse Picking", () => {
  let env: Awaited<ReturnType<typeof setupInteractionStudio>>;

  beforeEach(async () => {
    env = await setupInteractionStudio();
  });

  it("selects mesh on click via raycast", () => {
    const selectSpy = jest.fn();
    env.studio.eventBus.subscribe("runtime-entity-selected", selectSpy);

    const hitMesh = env.addTestMesh("ent-1");

    // Set raycast to return this mesh
    env.setRaycastResult([hitMesh]);

    // Simulate click
    env.simulatePointerDown(100, 50);

    expect(selectSpy).toHaveBeenCalledWith({ id: "ent-1" });
    expect(env.rendering.selection.select).toHaveBeenCalledWith("ent-1");
  });

  it("clears selection on empty click", () => {
    const selectSpy = jest.fn();
    env.studio.eventBus.subscribe("runtime-entity-selected", selectSpy);

    // Select an entity first
    env.studio.selectEntity("ent-1");
    expect(env.studio.getSelectedEntityId()).toBe("ent-1");

    // Set raycast to return no hits
    env.setRaycastResult([]);

    // Click on empty space
    env.simulatePointerDown(10, 10);

    expect(env.studio.getSelectedEntityId()).toBeNull();
  });
});
