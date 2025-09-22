import { ApplicationEventBus } from './ApplicationEventBus';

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
  };
  eventBus: ApplicationEventBus;
  raycaster: { setFromCamera: (pointer: any, camera: any) => void; intersectObjects: (objects: any[], recursive?: boolean) => any[] };
  pointer: { set: (x: number, y: number) => void };
}

export class InteractionSystem {
  private readonly graphics: IInteractionSystemDeps['graphics'];
  private readonly eventBus: ApplicationEventBus;
  private readonly raycaster: IInteractionSystemDeps['raycaster'];
  private readonly pointer: IInteractionSystemDeps['pointer'];
  private selectedEntityId: string | null = null;

  constructor(deps: IInteractionSystemDeps) {
    this.graphics = deps.graphics;
    this.eventBus = deps.eventBus;
    this.raycaster = deps.raycaster;
    this.pointer = deps.pointer;
  }

  // Factory helper to create with Three.js if available; isolates Three-specific construction here
  static createWithThree(deps: Omit<IInteractionSystemDeps, 'raycaster' | 'pointer'> & { three?: any }): InteractionSystem | null {
    const three = deps.three;
    if (!three) return null;
    try {
      const raycaster = new (three as any).Raycaster();
      const pointer = new (three as any).Vector2();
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
    this.eventBus.publish('entity-selected', { id });
  }

  public clearSelection(): void {
    if (this.selectedEntityId) {
      this.graphics.highlightSelection?.(null);
    }
    this.selectedEntityId = null;
  }

  public handlePointerDown(evt: { clientX: number; clientY: number; target: { getBoundingClientRect: () => { left: number; top: number; width: number; height: number } } }): void {
    const rect = evt.target.getBoundingClientRect();
    const x = ((evt.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((evt.clientY - rect.top) / rect.height) * 2 - 1);
    this.pointer.set(x, y);

    const scene = this.graphics.getScene();
    const camera = this.graphics.getCamera();
    try {
      this.raycaster.setFromCamera(this.pointer, camera || {});
    } catch { /* ignore in test env */ }
    let intersects: any[] = [];
    try {
      intersects = this.raycaster.intersectObjects(scene.children || [], true) || [];
    } catch { /* ignore */ }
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
  public startDrag(_entityId: string, _screenX: number, _screenY: number): void { /* to be implemented in refactor */ }
  public updateDrag(_screenX: number, _screenY: number): void { /* to be implemented in refactor */ }
  public endDrag(): void { /* to be implemented in refactor */ }
}
