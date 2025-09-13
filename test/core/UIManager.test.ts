import { UIManager } from '../../src/core/UIManager';
import { IUIManager } from '../../src/interfaces/IUIManager';

jest.mock('tweakpane', () => ({
  Pane: jest.fn(() => ({
    // Mock any methods that UIManager might call on Pane
  })),
}));

describe('UIManager', () => {
  let uiManager: IUIManager;

  beforeEach(() => {
    uiManager = new UIManager();
  });

  it('should be initialized', () => {
    expect(uiManager).toBeDefined();
  });
});
