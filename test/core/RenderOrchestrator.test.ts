import { RenderOrchestrator } from "@core/RenderOrchestrator";
import { IRenderer } from "@interfaces/IRenderer";
import type { RenderingContext } from "@rendering/RenderingContext";
import * as THREE from "three";

describe("RenderOrchestrator", () => {
  let mockRenderingContext: RenderingContext;
  let renderOrchestrator: RenderOrchestrator;
  let mockScene: THREE.Scene;
  let mockRenderer: IRenderer;
  let mockCamera: THREE.Camera;
  let mockWebGLRenderer: { render: jest.Mock };

  beforeEach(() => {
    mockScene = new THREE.Scene();
    mockCamera = new THREE.PerspectiveCamera();
    mockWebGLRenderer = {
      render: jest.fn(),
    };

    mockRenderingContext = {
      scene: mockScene,
      camera: mockCamera,
      renderer: mockWebGLRenderer,
      effects: {
        update: jest.fn(),
      },
    } as unknown as RenderingContext;

    mockRenderer = {
      update: jest.fn(),
      clear: jest.fn(),
      dispose: jest.fn(),
    } as unknown as IRenderer;

    renderOrchestrator = new RenderOrchestrator(mockRenderingContext);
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

  it("should update visual effects", () => {
    const deltaTime = 0.016;
    renderOrchestrator.update(deltaTime);
    expect(mockRenderingContext.effects.update).toHaveBeenCalledWith(deltaTime);
  });
});
