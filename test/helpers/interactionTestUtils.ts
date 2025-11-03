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
}

export async function setupInteractionStudio(): Promise<InteractionEnv> {
  const sceneChildren: any[] = [];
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

  function addTestMesh(id: string, opts: { selectable?: boolean } = {}) {
    const mesh = {
      type: "Mesh",
      userData: { entityId: id, selectable: opts.selectable !== false },
    };
    sceneChildren.push(mesh);
    return mesh;
  }

  function simulatePointerDown(x: number, y: number) {
    input.emit("pointerdown", { x, y });
  }
  function simulatePointerMove(x: number, y: number) {
    input.emit("pointermove", { x, y });
  }
  function simulatePointerUp(x: number, y: number) {
    input.emit("pointerup", { x, y });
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
  };
}
