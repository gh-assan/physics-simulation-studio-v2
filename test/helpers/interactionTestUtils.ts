/** Shared interaction & picking test utilities to reduce duplication across DragInteraction, MousePicking, SceneInteraction tests.
 *  Refactored to use createBaseTestEnvironment for consolidated mocks.
 */
import { Studio } from "@studio/Studio";
import { createBaseTestEnvironment } from "./baseTestEnv";

export interface InteractionEnv {
  studio: Studio;
  rendering: any;
  input: any;
  sceneChildren: any[];
  addTestMesh: (id: string, opts?: { selectable?: boolean }) => any;
  simulatePointerDown: (x: number, y: number) => void;
  simulatePointerMove: (x: number, y: number) => void;
  simulatePointerUp: (x: number, y: number) => void;
  /**
   * Control what the raycast returns for the next pointer interaction.
   * Set to meshes that should be hit, or empty array for no hits.
   */
  setRaycastResult: (meshes: any[]) => void;
}

export async function setupInteractionStudio(): Promise<InteractionEnv> {
  const sceneChildren: any[] = [];
  let raycastResults: any[] = [];

  const findMesh = (id: string) => sceneChildren.find((c) => c.userData?.entityId === id);
  const renderingFactory = () => {
    const r: any = {
      scene: {
        children: sceneChildren,
        add: (o: any) => sceneChildren.push(o),
      },
      camera: {},
      renderer: { render: jest.fn() },
      selection: {
        select: jest.fn(),
        deselect: jest.fn(),
      },
      effects: {
        flashCollision: jest.fn(),
        update: jest.fn(),
      },
      registry: {
        get: findMesh,
      },
      infrastructure: {},
    };
    return r;
  };

  const inputEvents: any[] = [];
  const input = {
    on: jest.fn((type: string, handler: any) => {
      inputEvents.push({ type, handler });
    }),
    emit: (type: string, data: any) => {
      inputEvents.filter((e) => e.type === type).forEach((e) => e.handler(data));
    },
  };

  createBaseTestEnvironment({ renderingFactory });

  const { Studio: Fresh } = await import("@studio/Studio");
  const studio = new Fresh();
  await studio.start();

  // Inject mock raycaster that returns our controlled results
  const interactionSystem = (studio as any).interactionSystem;
  if (interactionSystem) {
    const mockRaycaster = {
      setFromCamera: jest.fn(),
      intersectObjects: jest.fn(() => raycastResults.map((mesh) => ({ object: mesh }))),
    };
    (interactionSystem as any).raycaster = mockRaycaster;
  }

  function addTestMesh(id: string, opts: { selectable?: boolean } = {}) {
    const mesh = {
      type: "Mesh",
      userData: { entityId: id, selectable: opts.selectable !== false },
    };
    sceneChildren.push(mesh);
    return mesh;
  }

  function simulatePointerDown(x: number, y: number) {
    // Call InteractionSystem directly since Studio.handlePointerDown was removed
    const interactionSystem = (studio as any).interactionSystem;
    if (interactionSystem) {
      interactionSystem.handlePointerDown({
        clientX: x,
        clientY: y,
        target: {
          getBoundingClientRect: () => ({
            left: 0,
            top: 0,
            width: 800,
            height: 600,
          }),
        },
      });
    }
  }

  function simulatePointerMove(x: number, y: number) {
    input.emit("pointermove", { x, y });
  }

  function simulatePointerUp(x: number, y: number) {
    input.emit("pointerup", { x, y });
  }

  function setRaycastResult(meshes: any[]) {
    raycastResults = meshes;
  }

  // Retrieve the rendering instance from studio
  const renderingInstance: any = studio.rendering || renderingFactory();
  return {
    studio,
    rendering: renderingInstance,
    input,
    sceneChildren,
    addTestMesh,
    simulatePointerDown,
    simulatePointerMove,
    simulatePointerUp,
    setRaycastResult,
  };
}
