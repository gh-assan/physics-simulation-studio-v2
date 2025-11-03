import { Pane } from "tweakpane"; // Import Pane
import { IUIManager } from "../interfaces/IUIManager";
import type { RenderingContext } from "../rendering/RenderingContext";

export class VisibilityOrchestrator {
  private rendering: RenderingContext;
  private uiManager: IUIManager;
  private uiElements: Map<string, Pane> = new Map(); // Map to store UI elements

  constructor(rendering: RenderingContext, uiManager: IUIManager) {
    this.rendering = rendering;
    this.uiManager = uiManager;
    // Register the main Tweakpane panel
    this.uiElements.set("main-ui", this.uiManager.getPane());
  }

  public hide(identifier: string): void {
    const scene = this.rendering.scene;
    const object = scene.getObjectByName(identifier);
    if (object) {
      object.visible = false;
    }

    const uiElement = this.uiElements.get(identifier);
    if (uiElement) {
      uiElement.hidden = true;
    }
  }

  public show(identifier: string): void {
    const scene = this.rendering.scene;
    const object = scene.getObjectByName(identifier);
    if (object) {
      object.visible = true;
    }

    const uiElement = this.uiElements.get(identifier);
    if (uiElement) {
      uiElement.hidden = false;
    }
  }
}
