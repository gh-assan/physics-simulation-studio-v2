import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { InteractionSystem } from "@core/InteractionSystem";

/**
 * Drag Events Spec (expected FAIL until events implemented):
 * - startDrag emits drag-started { entityId }
 * - updateDrag emits drag-updated { entityId, screenX, screenY }
 * - endDrag emits drag-ended { entityId }
 */

describe("InteractionSystem Drag Events (TDD - expected FAIL)", () => {
  it("emits drag lifecycle events", () => {
    const eventBus = new ApplicationEventBus();
    const mesh = {
      userData: { entityId: "drag-ev" },
      position: { set: jest.fn() },
    };
    const scene = { children: [mesh] };
    const graphics = {
      getScene: jest.fn(() => scene),
      getCamera: jest.fn(() => ({})),
      getMesh: jest.fn((id: string) => (id === "drag-ev" ? mesh : undefined)),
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
    system.selectEntity("drag-ev");

    const started = jest.fn();
    const updated = jest.fn();
    const ended = jest.fn();
    eventBus.subscribe("drag-started", started);
    eventBus.subscribe("drag-updated", updated);
    eventBus.subscribe("drag-ended", ended);

    (system as any).startDrag("drag-ev", 10, 10);
    (system as any).updateDrag(20, 30);
    (system as any).endDrag();

    expect(started).toHaveBeenCalledWith({ entityId: "drag-ev" });
    expect(updated).toHaveBeenCalled();
    expect(ended).toHaveBeenCalledWith({ entityId: "drag-ev" });
  });
});
