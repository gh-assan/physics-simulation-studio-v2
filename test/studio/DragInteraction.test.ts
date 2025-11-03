import { setupInteractionStudio } from "../helpers/interactionTestUtils";

/**
 * Drag Interaction Spec:
 * - startDrag(entityId, screenX, screenY) records drag state and freezes physics influence.
 * - updateDrag(screenX, screenY) updates mesh position.
 * - endDrag() clears drag state.
 * - While dragging, selected entity id remains the dragged id.
 * Uses public Studio API without monkey patching.
 */

describe("Drag Interaction", () => {
  let env: Awaited<ReturnType<typeof setupInteractionStudio>>;

  beforeEach(async () => {
    env = await setupInteractionStudio();
    const mesh = env.addTestMesh("drag-1");
    mesh.position = { set: jest.fn(), x: 0, y: 0, z: 0 };
    env.studio.selectEntity("drag-1");
  });

  it("drag lifecycle updates mesh position and clears state", () => {
    const mesh = env.sceneChildren.find((m) => m.userData.entityId === "drag-1");

    // Start drag using public API
    env.studio.startDrag("drag-1", 100, 50);
    expect(env.studio.getDragState()?.entityId).toBe("drag-1");

    // Update drag position
    env.studio.updateDrag(120, 70);
    expect(mesh.position.set).toHaveBeenCalled();

    // End drag
    env.studio.endDrag();
    expect(env.studio.getDragState()).toBeNull();
  });
});
