import { ApplicationEventBus } from "@core/ApplicationEventBus";

/**
 * InteractionSystem Selection Spec (drives extraction from Studio):
 * Goal: Selection & raycast logic lives outside Studio in a dedicated system.
 * This test defines the contract for the new InteractionSystem before implementation.
 *
 * Contract (initial slice):
 * - new InteractionSystem({ graphics, eventBus, raycastImpl })
 * - handlePointerDown(evtLike) performs raycast selection like current Studio.handlePointerDown
 * - Publishes 'runtime-entity-selected' when a mesh with userData.entityId is hit
 * - Clears selection (entity-selected not re-fired) and exposes getSelectedEntityId() returning null on empty space click
 * - Uses injected raycastImpl (dependency inversion) instead of constructing THREE.Raycaster inside Studio
 *
 * This file intentionally imports @core/InteractionSystem which does NOT exist yet; the failing test
 * establishes the red phase for TDD before we implement the system & refactor Studio.
 */

// NOTE: This import will fail until InteractionSystem.ts is created.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { InteractionSystem } from "@core/InteractionSystem";

describe("InteractionSystem Selection (TDD - expected FAIL initially)", () => {
  it("selects entity on raycast hit and clears on miss", () => {
    const eventBus = new ApplicationEventBus();

    const hitMesh = { userData: { entityId: "sel-1" } };
    const scene = { children: [hitMesh] };

    const raycastImpl = {
      setFromCamera: jest.fn(),
      intersectObjects: jest.fn(),
    };

    // First call returns a hit, second call returns empty array
    raycastImpl.intersectObjects.mockReturnValueOnce([{ object: hitMesh }]).mockReturnValueOnce([]);

    const graphics = {
      getScene: jest.fn(() => scene),
      getCamera: jest.fn(() => ({})),
      highlightSelection: jest.fn(),
    };

    const system = new InteractionSystem({
      graphics: graphics as any,
      eventBus,
      raycaster: raycastImpl as any,
      pointer: { set: jest.fn() } as any,
    });

    const selectedSpy = jest.fn();
    eventBus.subscribe("runtime-entity-selected", selectedSpy);

    // Simulate pointer down over the mesh
    system.handlePointerDown({
      clientX: 50,
      clientY: 25,
      target: {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 100,
          height: 50,
        }),
      },
    });

    expect(selectedSpy).toHaveBeenCalledWith({ id: "sel-1" });
    expect(system.getSelectedEntityId()).toBe("sel-1");
    expect(graphics.highlightSelection).toHaveBeenCalledWith("sel-1");

    // Second click in empty space -> clears selection
    system.handlePointerDown({
      clientX: 10,
      clientY: 10,
      target: {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 100,
          height: 50,
        }),
      },
    });

    expect(system.getSelectedEntityId()).toBeNull();
  });
});
