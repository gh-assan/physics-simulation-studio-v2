import { setupInteractionStudio } from "../helpers/interactionTestUtils";

/**
 * Drag Interaction Spec (initial slice):
 * - startDrag(entityId, screenX, screenY) records drag state and freezes physics influence (no release impulse yet).
 * - updateDrag(screenX, screenY) updates mesh position (simulated by adjusting mesh directly via GraphicsManager.getMesh).
 * - endDrag() clears drag state.
 * - While dragging, selected entity id remains the dragged id.
 * - After endDrag, physics resumes (for now we just ensure state cleared; impulse extension later).
 */

describe("Drag Interaction", () => {
  let studio: any;
  let mesh: any;

  beforeEach(async () => {
    const env = await setupInteractionStudio();
    studio = env.studio;
    mesh = env.addTestMesh("drag-1");
    mesh.position = { set: jest.fn() };
    studio.selectEntity("drag-1");
  });

  it("drag lifecycle updates mesh position and clears state", () => {
    studio.startDrag("drag-1", 100, 50);
    // Expect internal state reflects dragging id
    expect(studio.getDragState()?.entityId).toBe("drag-1");

    // Simulate movement
    studio.updateDrag(120, 70);
    expect(mesh.position.set).toHaveBeenCalled();

    // End drag
    studio.endDrag();
    expect(studio.getDragState()).toBeNull();
  });
});
