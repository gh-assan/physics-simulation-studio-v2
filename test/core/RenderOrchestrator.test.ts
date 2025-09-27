import { RenderOrchestrator } from "@core/RenderOrchestrator";
import { World } from "@dimforge/rapier3d-compat";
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
  let mockPhysicsWorld: World;
  let mockScene: THREE.Scene;
  let mockRenderer: IRenderer;

  beforeEach(() => {
    mockScene = {
      add: jest.fn(),
      getObjectByName: jest.fn(),
      remove: jest.fn(),
    } as unknown as THREE.Scene;
    mockPhysicsWorld = { step: jest.fn() } as unknown as World;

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
    renderOrchestrator.update(mockPhysicsWorld, 0);
    expect(mockRenderer.update).toHaveBeenCalledWith(
      mockPhysicsWorld,
      mockScene,
      0,
    );

    renderOrchestrator.unregisterRenderer(mockRenderer);
    (mockRenderer.update as jest.Mock).mockClear();
    renderOrchestrator.update(mockPhysicsWorld, 0);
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

    renderOrchestrator.update(mockPhysicsWorld, deltaTime);

    expect(mockRenderer1.update).toHaveBeenCalledWith(
      mockPhysicsWorld,
      mockScene,
      deltaTime,
    );
    expect(mockRenderer2.update).toHaveBeenCalledWith(
      mockPhysicsWorld,
      mockScene,
      deltaTime,
    );
  });
});
