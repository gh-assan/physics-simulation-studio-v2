import { UIManager } from '../../src/core/UIManager';
import { IUIManager } from '../../src/interfaces/IUIManager';

describe('UIManager', () => {
  let uiManager: IUIManager;

  beforeEach(() => {
    uiManager = new UIManager();
  });

  it('should be initialized', () => {
    expect(uiManager).toBeDefined();
  });
});
