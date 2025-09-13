import { Studio } from '../../src/studio/Studio';

// Mock the core modules to avoid initialization issues in tests
jest.mock('@core/GraphicsManager');
jest.mock('@core/PhysicsEngine');
jest.mock('@core/UIManager');
jest.mock('@core/World');
jest.mock('@core/RenderOrchestrator');
jest.mock('@core/VisibilityOrchestrator');
jest.mock('@core/PluginRegistry');

describe('Studio Application Loop', () => {
  let studio: Studio;

  beforeEach(() => {
    studio = new Studio();
  });

  it('should be initialized', () => {
    expect(studio).toBeDefined();
  });

  it('should have proper delta time calculation', () => {
    expect(typeof studio.getDeltaTime).toBe('function');
    const deltaTime = studio.getDeltaTime();
    expect(deltaTime).toBeGreaterThan(0);
    expect(deltaTime).toBeLessThan(1); // Should be a reasonable frame time
  });

  it('should support pause and resume functionality', () => {
    expect(typeof studio.pause).toBe('function');
    expect(typeof studio.resume).toBe('function');
    expect(typeof studio.isPaused).toBe('function');

    expect(studio.isPaused()).toBe(false); // Should not be paused initially

    studio.pause();
    expect(studio.isPaused()).toBe(true);

    studio.resume();
    expect(studio.isPaused()).toBe(false);
  });

  it('should track performance metrics', () => {
    expect(typeof studio.getPerformanceMetrics).toBe('function');
    const metrics = studio.getPerformanceMetrics();
    expect(metrics).toHaveProperty('fps');
    expect(metrics).toHaveProperty('frameTime');
    expect(metrics).toHaveProperty('totalFrames');
  });
});
