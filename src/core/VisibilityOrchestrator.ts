import * as THREE from "three"; // Import THREE
import { Pane } from "tweakpane"; // Import Pane
import { IGraphicsManager } from "../interfaces/IGraphicsManager";
import { IUIManager } from "../interfaces/IUIManager";

export class VisibilityOrchestrator {
  private graphicsManager: IGraphicsManager;
  private uiManager: IUIManager;
  private uiElements: Map<string, Pane> = new Map(); // Map to store UI elements

  constructor(graphicsManager: IGraphicsManager, uiManager: IUIManager) {
    this.graphicsManager = graphicsManager;
    this.uiManager = uiManager;
    // Register the main Tweakpane panel
    this.uiElements.set("main-ui", this.uiManager.getPane());
  }

  public hide(identifier: string): void {
    const scene = this.graphicsManager.getScene();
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
    const scene = this.graphicsManager.getScene();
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
