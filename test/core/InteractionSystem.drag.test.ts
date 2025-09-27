import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { InteractionSystem } from "@core/InteractionSystem";

/**
 * InteractionSystem Drag Spec (expected to FAIL until drag implemented):
 * Contract slice:
 * - startDrag(entityId, sx, sy) records state and selects entity
 * - updateDrag(nx, ny) causes mesh.position.set invoked with adjusted coordinates (any call accepted for now)
 * - endDrag() clears drag state
 */

describe("InteractionSystem Drag (TDD - expected FAIL initially)", () => {
  it("records drag state, updates mesh, and clears on end", () => {
    const eventBus = new ApplicationEventBus();
    const mesh = {
      userData: { entityId: "drag-42" },
      position: { set: jest.fn() },
    };
    const scene = { children: [mesh] };
    const graphics = {
      getScene: jest.fn(() => scene),
      getCamera: jest.fn(() => ({})),
      getMesh: jest.fn((id: string) => (id === "drag-42" ? mesh : undefined)),
      highlightSelection: jest.fn(),
    };
    const raycaster = {
      setFromCamera: jest.fn(),
      intersectObjects: jest.fn(() => []),
    };
    const pointer = { set: jest.fn() };

    const system = new InteractionSystem({
      graphics: graphics as any,
      eventBus,
      raycaster: raycaster as any,
      pointer: pointer as any,
    });

    // Pre-select entity via public API (or drag should select)
    system.selectEntity("drag-42");

    // Start drag
    (system as any).startDrag("drag-42", 100, 50);
    expect((system as any).getDragState?.()?.entityId).toBe("drag-42");

    // Update drag
    (system as any).updateDrag(120, 80);
    expect(mesh.position.set).toHaveBeenCalled();

    // End drag
    (system as any).endDrag();
    expect((system as any).getDragState?.()).toBeNull();
  });
});
