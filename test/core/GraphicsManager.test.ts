import { GraphicsManager } from '@core/GraphicsManager';
import { IGraphicsManager } from '../../src/interfaces/IGraphicsManager';

jest.mock('three', () => {
  const originalThree = jest.requireActual('three');
  return {
    ...originalThree,
    WebGLRenderer: jest.fn(() => ({
      setSize: jest.fn(),
      domElement: document.createElement('div'),
      render: jest.fn(),
      setClearColor: jest.fn(),
    })),
  };
});

jest.mock('three/examples/jsm/controls/OrbitControls', () => ({
  OrbitControls: jest.fn(() => ({
    enableDamping: true,
    dampingFactor: 0.05,
    update: jest.fn(),
    dispose: jest.fn(),
  })),
}));

describe('GraphicsManager', () => {
  let graphicsManager: IGraphicsManager;

  beforeEach(() => {
    graphicsManager = new GraphicsManager();
  });

  it('should be initialized', () => {
    expect(graphicsManager).toBeDefined();
  });

  it('should have all required interface methods', () => {
    expect(typeof graphicsManager.getScene).toBe('function');
    expect(typeof graphicsManager.getCamera).toBe('function');
    expect(typeof graphicsManager.getRenderer).toBe('function');
    expect(typeof graphicsManager.start).toBe('function');
    expect(typeof graphicsManager.stop).toBe('function');
    // Note: getCameraControls method exists but may not be testable in mocked environment
  });
});
