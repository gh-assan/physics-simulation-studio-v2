import { Studio } from "@studio/Studio";
import * as THREE from "three";

/**
 * Drag Interaction Spec (initial slice):
 * - startDrag(entityId, screenX, screenY) records drag state and freezes physics influence (no release impulse yet).
 * - updateDrag(screenX, screenY) updates mesh position (simulated by adjusting mesh directly via GraphicsManager.getMesh).
 * - endDrag() clears drag state.
 * - While dragging, selected entity id remains the dragged id.
 * - After endDrag, physics resumes (for now we just ensure state cleared; impulse extension later).
 */

describe("Drag Interaction", () => {
  let studio: Studio;
  let graphicsMock: any;
  let mesh: any;

  beforeEach(async () => {
    mesh = { userData: { entityId: "drag-1" }, position: { set: jest.fn() } };
    graphicsMock = {
      addRenderCallback: jest.fn(),
      start: jest.fn(),
      stop: jest.fn(),
      getScene: jest.fn(() => ({ children: [mesh] })),
      getMesh: jest.fn((id: string) => (id === "drag-1" ? mesh : undefined)),
      highlightSelection: jest.fn(),
      getCamera: jest.fn(() => ({
        position: new THREE.Vector3(0, 0, 0),
        getWorldDirection: jest.fn(() => new THREE.Vector3(0, 0, -1)),
        projectionMatrix: new THREE.Matrix4(), // Add this
        matrixWorld: new THREE.Matrix4(), // Add this
      })),
      attachVisualEffects: jest.fn(),
    };

    // Avoid resetting modules to prevent duplicate three instances warning
    jest.doMock("@core/GraphicsManager", () => ({
      GraphicsManager: jest.fn().mockImplementation(() => graphicsMock),
    }));
    jest.doMock("@core/PhysicsEngine", () => ({
      PhysicsEngine: jest
        .fn()
        .mockImplementation(() => ({
          init: jest.fn().mockResolvedValue(undefined),
          isInitialized: jest.fn(() => true),
          getWorld: jest.fn(() => ({})),
        })),
    }));
    jest.doMock("@core/UIManager");
    jest.doMock("@core/World", () => ({
      World: jest
        .fn()
        .mockImplementation(() => ({ getEntities: jest.fn(() => []) })),
    }));
    jest.doMock("@core/RenderOrchestrator", () => ({
      RenderOrchestrator: jest
        .fn()
        .mockImplementation(() => ({ update: jest.fn() })),
    }));
    jest.doMock("@core/VisibilityOrchestrator");
    jest.doMock("@core/PluginRegistry", () => ({
      PluginRegistry: jest
        .fn()
        .mockImplementation(() => ({
          autoRegisterPlugins: jest.fn().mockResolvedValue(undefined),
          getPlugins: jest.fn(() => []),
        })),
    }));

    const { Studio: Fresh } = await import("@studio/Studio");
    studio = new Fresh();
    await studio.start();
    // Pre-select entity using public API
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
