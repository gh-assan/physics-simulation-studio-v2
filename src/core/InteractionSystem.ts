import { EVT_RUNTIME_ENTITY_SELECTED } from "@core/runtimeEvents";
import { IStudioEventMap } from "../interfaces/IApplicationEventBus";
import { ApplicationEventBus } from "./ApplicationEventBus";

/**
 * InteractionSystem
 * Extracted from Studio to decouple pointer/raycast selection & drag logic.
 * Initial slice focuses on selection (aligns with InteractionSystem.selection.test.ts contract).
 * Drag lifecycle methods will be filled in during subsequent refactor from Studio.
 */
export interface IInteractionSystemDeps {
  graphics: {
    getScene: () => any;
    getCamera: () => any;
    highlightSelection?: (id: string | null) => void;
    getMesh?: (id: string) =>
      | {
          position: {
            x: number;
            y: number;
            z: number;
            set?: (...args: any[]) => void;
          };
        }
      | undefined;
  };
  eventBus: ApplicationEventBus<IStudioEventMap>;
  raycaster: {
    setFromCamera: (pointer: any, camera: any) => void;
    intersectObjects: (objects: any[], recursive?: boolean) => any[];
  };
  pointer: { set: (x: number, y: number) => void };
}

export class InteractionSystem {
  private readonly graphics: IInteractionSystemDeps["graphics"];
  private readonly eventBus: ApplicationEventBus<IStudioEventMap>;
  private readonly raycaster: IInteractionSystemDeps["raycaster"];
  private readonly pointer: IInteractionSystemDeps["pointer"];
  private selectedEntityId: string | null = null;
  private dragState: {
    entityId: string;
    screenX: number;
    screenY: number;
  } | null = null;

  constructor(deps: IInteractionSystemDeps) {
    this.graphics = deps.graphics;
    this.eventBus = deps.eventBus;
    this.raycaster = deps.raycaster;
    this.pointer = deps.pointer;
  }

  // Factory helper to create with Three.js if available; isolates Three-specific construction here
  static createWithThree(
    deps: Omit<IInteractionSystemDeps, "raycaster" | "pointer"> & {
      three?: any;
    }
  ): InteractionSystem | null {
    interface ThreeLike {
      Raycaster: new () => {
        setFromCamera: (pointer: any, camera: any) => void;
        intersectObjects: (objects: any[], recursive?: boolean) => any[];
      };
      Vector2: new () => { set: (x: number, y: number) => void };
    }
    let three: ThreeLike | undefined = deps.three as ThreeLike | undefined;
    if (!three) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require("three");
        // Narrow assignment by picking only required constructors
        three = { Raycaster: mod.Raycaster, Vector2: mod.Vector2 } as ThreeLike;
      } catch {
        return null; // three not available
      }
    }
    if (!three?.Raycaster || !three?.Vector2) return null;
    try {
      const raycaster = new three.Raycaster();
      const pointer = new three.Vector2();
      return new InteractionSystem({
        graphics: deps.graphics,
        eventBus: deps.eventBus,
        raycaster,
        pointer,
      });
    } catch {
      return null;
    }
  }

  public getSelectedEntityId(): string | null {
    return this.selectedEntityId;
  }

  public selectEntity(id: string): void {
    this.selectedEntityId = id;
    this.graphics.highlightSelection?.(id);
    this.eventBus.publish("entity-selected", { id });
    this.eventBus.publish(EVT_RUNTIME_ENTITY_SELECTED, { id });
  }

  public clearSelection(): void {
    if (this.selectedEntityId) {
      this.graphics.highlightSelection?.(null);
    }
    this.selectedEntityId = null;
  }

  public handlePointerDown(evt: {
    clientX: number;
    clientY: number;
    target: {
      getBoundingClientRect: () => {
        left: number;
        top: number;
        width: number;
        height: number;
      };
    };
  }): void {
    const rect = evt.target.getBoundingClientRect();
    const x = ((evt.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((evt.clientY - rect.top) / rect.height) * 2 - 1);
    this.pointer.set(x, y);

    const scene = this.graphics.getScene();
    const camera = this.graphics.getCamera();
    try {
      this.raycaster.setFromCamera(this.pointer, camera || {});
    } catch {
      /* ignore in test env */
    }
    let intersects: any[] = [];
    try {
      intersects = this.raycaster.intersectObjects(scene.children || [], true) || [];
    } catch {
      /* ignore */
    }
    if (intersects.length > 0) {
      const first = intersects[0].object;
      const entityId = first?.userData?.entityId;
      if (entityId) {
        this.selectEntity(entityId);
        return;
      }
    }
    this.clearSelection();
  }

  // Drag API placeholders (to be wired from Studio during refactor)
  public startDrag(entityId: string, screenX: number, screenY: number): void {
    this.dragState = { entityId, screenX, screenY };
    // Ensure entity is selected
    if (this.selectedEntityId !== entityId) {
      this.selectEntity(entityId);
    }
    this.eventBus.publish("drag-started", { entityId });
  }

  public updateDrag(screenX: number, screenY: number): void {
    if (!this.dragState) return;
    const mesh = this.graphics.getMesh?.(this.dragState.entityId);
    if (!mesh) return;
    const deltaX = (screenX - this.dragState.screenX) * 0.01;
    const deltaY = (screenY - this.dragState.screenY) * 0.01;
    try {
      mesh.position.set?.(mesh.position.x + deltaX, mesh.position.y - deltaY, mesh.position.z);
    } catch {
      /* ignore positioning errors in test env */
    }
    this.dragState.screenX = screenX;
    this.dragState.screenY = screenY;
    this.eventBus.publish("drag-updated", {
      entityId: this.dragState.entityId,
      screenX,
      screenY,
    });
  }

  public endDrag(): void {
    const endedId = this.dragState?.entityId;
    this.dragState = null;
    if (endedId) {
      this.eventBus.publish("drag-ended", { entityId: endedId });
    }
  }

  public getDragState(): {
    entityId: string;
    screenX: number;
    screenY: number;
  } | null {
    return this.dragState ? { ...this.dragState } : null;
  }
}
