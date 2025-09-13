import { GraphicsManager } from '../../src/core/GraphicsManager';
import { IGraphicsManager } from '../../src/interfaces/IGraphicsManager';

jest.mock('three', () => {
  const originalThree = jest.requireActual('three');
  return {
    ...originalThree,
    WebGLRenderer: jest.fn(() => ({
      setSize: jest.fn(),
      domElement: document.createElement('div'),
    })),
  };
});

describe('GraphicsManager', () => {
  let graphicsManager: IGraphicsManager;

  beforeEach(() => {
    graphicsManager = new GraphicsManager();
  });

  it('should be initialized', () => {
    expect(graphicsManager).toBeDefined();
  });
});
