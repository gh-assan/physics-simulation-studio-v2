/** Shared interaction & picking test utilities to reduce duplication across DragInteraction, MousePicking, SceneInteraction tests.
 *  Refactored to use createBaseTestEnvironment for consolidated mocks.
 */
import { Studio } from "@studio/Studio";
import { createBaseTestEnvironment } from "./baseTestEnv";

export interface InteractionEnv {
  studio: Studio;
  graphics: any;
  input: any;
  sceneChildren: any[];
  addTestMesh: (id: string, opts?: { selectable?: boolean }) => any;
  simulatePointerDown: (x: number, y: number) => void;
  simulatePointerMove: (x: number, y: number) => void;
  simulatePointerUp: (x: number, y: number) => void;
}

export async function setupInteractionStudio(): Promise<InteractionEnv> {
  const sceneChildren: any[] = [];
  const findMesh = (id: string) =>
    sceneChildren.find((c) => c.userData?.entityId === id);
  const graphicsFactory = () => {
    const g: any = {
      addRenderCallback: jest.fn(),
      start: jest.fn(),
      stop: jest.fn(),
      getScene: jest.fn(() => ({
        children: sceneChildren,
        add: (o: any) => sceneChildren.push(o),
      })),
      getCamera: jest.fn(() => ({})),
      highlightSelection: jest.fn(),
      flashCollision: jest.fn(),
      attachVisualEffects: jest.fn(),
      getMesh: findMesh,
    };
    return g;
  };

  const inputEvents: any[] = [];
  const input = {
    on: jest.fn((type: string, handler: any) => {
      inputEvents.push({ type, handler });
    }),
    emit: (type: string, data: any) => {
      inputEvents
        .filter((e) => e.type === type)
        .forEach((e) => e.handler(data));
    },
  };

  createBaseTestEnvironment({ graphicsFactory });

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

  // Retrieve the graphics instance from studio if exposed, otherwise recreate (tests rely mostly on spy behavior already set)
  const graphicsInstance: any = (studio as any).graphics || graphicsFactory();
  return {
    studio,
    graphics: graphicsInstance,
    input,
    sceneChildren,
    addTestMesh,
    simulatePointerDown,
    simulatePointerMove,
    simulatePointerUp,
  };
}
