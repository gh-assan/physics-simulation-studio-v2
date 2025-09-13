import { Pane } from 'tweakpane';
import { IUIManager } from '../interfaces/IUIManager';

export class UIManager implements IUIManager {
  private pane: Pane;

  constructor() {
    this.pane = new Pane();
  }

  public getPane(): Pane {
    return this.pane;
  }
}
