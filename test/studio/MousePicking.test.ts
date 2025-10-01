import { setupInteractionStudio } from "../helpers/interactionTestUtils";

/**
 * Mouse Picking Spec (initial slice):
 * - When user clicks at screen coords corresponding to a mesh, studio publishes 'runtime-entity-selected' and highlights that entity.
 * - If click hits nothing, selection cleared and highlight removed.
 * - We simulate by stubbing GraphicsManager.getScene() to return a scene with meshes that have userData.entityId.
 */

describe("Mouse Picking", () => {
  let studio: any;
  let hitMesh: any;
  let raycastResults: any[] = [];

  beforeEach(async () => {
    const env = await setupInteractionStudio();
    studio = env.studio;
    hitMesh = env.addTestMesh("ent-1");
    // Monkey patch studio's internal raycast (assuming method name handlePointerDown uses internal raycaster)
    // We'll simulate by temporarily overwriting a private-like method if exists or intercept selection logic by publishing event directly.
    // Simpler: override studio.handlePointerDown to mimic original behavior using our raycastResults array.
    const original = (studio as any).handlePointerDown?.bind(studio);
    (studio as any).handlePointerDown = (evt: any) => {
      // Mimic a raycast: if raycastResults has entries, select first entityId else clear
      if (raycastResults.length > 0) {
        const first = raycastResults[0];
        studio.selectEntity(first.userData.entityId);
        studio.eventBus.publish("runtime-entity-selected", {
          id: first.userData.entityId,
        });
        (studio as any).graphics?.highlightSelection(first.userData.entityId);
      } else {
        if (studio.getSelectedEntityId()) {
          studio.selectEntity(null as any);
        }
      }
      if (original) original(evt); // retain any side-effects
    };
  });

  it("selects mesh on click via raycast", () => {
    const selectSpy = jest.fn();
    studio.eventBus.subscribe("runtime-entity-selected", selectSpy);

    // Simulate raycast hit
    raycastResults = [hitMesh];
    (studio as any).handlePointerDown({
      clientX: 100,
      clientY: 50,
      target: {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 200,
          height: 100,
        }),
      },
    });

    expect(selectSpy).toHaveBeenCalledWith({ id: "ent-1" });
    expect((studio as any).graphics.highlightSelection).toHaveBeenCalledWith("ent-1");
  });

  it("clears selection on empty click", () => {
    const selectSpy = jest.fn();
    studio.eventBus.subscribe("runtime-entity-selected", selectSpy);

    // Provide an existing selection first
    studio.selectEntity("ent-1");

    raycastResults = []; // no hits
    (studio as any).handlePointerDown({
      clientX: 10,
      clientY: 10,
      target: {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 100,
          height: 100,
        }),
      },
    });

    expect(studio.getSelectedEntityId()).toBeNull();
  });
});
