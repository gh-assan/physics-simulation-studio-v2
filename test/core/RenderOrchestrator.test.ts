import { RenderOrchestrator } from "@core/RenderOrchestrator";
import { World } from "@dimforge/rapier3d-compat"; // legacy (to be removed) but no longer used in update path
import { IGraphicsManager } from "@interfaces/IGraphicsManager";
import { IRenderer } from "@interfaces/IRenderer";
import * as THREE from "three";

// Mock Rapier's World for testing purposes
jest.mock("@dimforge/rapier3d-compat", () => ({
  World: jest.fn(() => ({
    step: jest.fn(),
  })),
}));

describe("RenderOrchestrator", () => {
  let mockGraphicsManager: IGraphicsManager;
  let renderOrchestrator: RenderOrchestrator;
  // Removed physics world dependency from orchestrator; retained type import only for backward compatibility comment.
  let mockScene: THREE.Scene;
  let mockRenderer: IRenderer;

  beforeEach(() => {
    mockScene = {
      add: jest.fn(),
      getObjectByName: jest.fn(),
      remove: jest.fn(),
    } as unknown as THREE.Scene;
    // No physics world needed after refactor

    mockGraphicsManager = {
      getScene: jest.fn().mockReturnValue(mockScene),
      getCamera: jest.fn(),
      getRenderer: jest.fn(),
      getCameraControls: jest.fn(),
      start: jest.fn(),
      stop: jest.fn(),
      addRenderCallback: jest.fn(),
      removeRenderCallback: jest.fn(),
      addMesh: jest.fn(),
      removeMesh: jest.fn(),
      updateMesh: jest.fn(),
      // New physics object methods
      removeTestObjects: jest.fn(),
      createPhysicsObject: jest.fn(),
      removePhysicsObject: jest.fn(),
      updateObjectTransform: jest.fn(),
      getMesh: jest.fn(),
      highlightSelection: jest.fn(),
      flashCollision: jest.fn(),
      updateCollisionFlashes: jest.fn(),
      ensureInfrastructure: jest.fn().mockReturnValue({ added: 0, total: 0 }),
      setBackgroundColor: jest.fn(),
      attachVisualEffects: jest.fn(),
      // Phase 31.A: New API mocks
      addLight: jest.fn(),
      updateLight: jest.fn(),
      removeLight: jest.fn(),
      setAppearancePolicy: jest.fn(),
      getAppearancePolicy: jest.fn().mockReturnValue("core-default"),
      setInfrastructureMode: jest.fn(),
      getInfrastructureMode: jest.fn().mockReturnValue("studio-default"),
      registerMeshObserver: jest.fn().mockReturnValue(() => {}),
    };

    mockRenderer = {
      update: jest.fn(),
      clear: jest.fn(),
      dispose: jest.fn(),
    } as unknown as IRenderer;

    renderOrchestrator = new RenderOrchestrator(mockGraphicsManager);
  });

  it("should be initialized", () => {
    expect(renderOrchestrator).toBeDefined();
  });

  it("should register and unregister renderers", () => {
    renderOrchestrator.registerRenderer(mockRenderer);
    renderOrchestrator.update(0);
    expect(mockRenderer.update).toHaveBeenCalledWith(mockScene, 0);

    renderOrchestrator.unregisterRenderer(mockRenderer);
    (mockRenderer.update as jest.Mock).mockClear();
    renderOrchestrator.update(0);
    expect(mockRenderer.update).not.toHaveBeenCalled();
  });

  it("should call update on all registered renderers", () => {
    const mockRenderer1: IRenderer = {
      update: jest.fn(),
      clear: jest.fn(),
      dispose: jest.fn(),
    };
    const mockRenderer2: IRenderer = {
      update: jest.fn(),
      clear: jest.fn(),
      dispose: jest.fn(),
    };
    const deltaTime = 0.1;

    renderOrchestrator.registerRenderer(mockRenderer1);
    renderOrchestrator.registerRenderer(mockRenderer2);

    renderOrchestrator.update(deltaTime);

    expect(mockRenderer1.update).toHaveBeenCalledWith(mockScene, deltaTime);
    expect(mockRenderer2.update).toHaveBeenCalledWith(mockScene, deltaTime);
  });
});
