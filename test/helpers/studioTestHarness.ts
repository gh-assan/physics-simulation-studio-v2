import { Studio } from "@studio/Studio";

/**
 * Shared Studio test harness to reduce duplication across UI & simulation tests.
 * Provides:
 *  - createTestStudio(): creates & starts a Studio instance with common mocks
 *  - mockGraphics(): returns a standardized graphics mock shape
 *  - mockBasicEnvironment(): injects DOM scaffolding required by various tests
 *
 * Intent: Replace per-file copy/paste of jest.mock blocks and DOM setup.
 * NOTE: We centralize the jest.mock() calls here; individual tests should import this module BEFORE importing other
 * Studio-related modules that rely on these mocks (import side-effect early).
 */

// Centralized jest mocks (executed once when this module loads)
jest.mock("@core/GraphicsManager", () => ({
  GraphicsManager: jest.fn().mockImplementation(() => ({
    addRenderCallback: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    getCamera: jest.fn(() => ({})),
    getScene: jest.fn(() => ({ children: [] })),
    highlightSelection: jest.fn(),
    flashCollision: jest.fn(),
    attachVisualEffects: jest.fn(),
  })),
}));

jest.mock("@core/PhysicsEngine", () => ({
  PhysicsEngine: jest.fn().mockImplementation(() => ({
    init: jest.fn().mockResolvedValue(undefined),
    isInitialized: jest.fn(() => true),
    getWorld: jest.fn(() => ({})),
    step: jest.fn(),
  })),
}));

jest.mock("@core/UIManager");

jest.mock("@core/World", () => ({
  World: jest.fn().mockImplementation(() => ({
    addEntity: jest.fn(),
    getEntities: jest.fn(() => []),
    addSystem: jest.fn(),
    getSystems: jest.fn(() => []),
    run: jest.fn(),
    clear: jest.fn(),
  })),
}));

jest.mock("@core/RenderOrchestrator", () => ({
  RenderOrchestrator: jest
    .fn()
    .mockImplementation(() => ({ update: jest.fn() })),
}));

jest.mock("@core/VisibilityOrchestrator");

jest.mock("@core/PluginRegistry", () => ({
  PluginRegistry: jest.fn().mockImplementation(() => ({
    autoRegisterPlugins: jest.fn().mockResolvedValue(undefined),
    getPlugins: jest.fn(() => []),
  })),
}));

export interface TestStudioResult {
  studio: Studio;
  graphics: any;
  renderOrchestrator: any;
}

export function mockGraphics(overrides: Partial<any> = {}) {
  const base = {
    addRenderCallback: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    getCamera: jest.fn(() => ({})),
    getScene: jest.fn(() => ({ children: [] })),
    highlightSelection: jest.fn(),
    flashCollision: jest.fn(),
    attachVisualEffects: jest.fn(),
  };
  return { ...base, ...overrides };
}

export function mockBasicEnvironment(html = '<div id="tp"></div>') {
  document.body.innerHTML = html;
}

/**
 * Creates and starts a Studio instance using centralized mocks.
 * Allows injection of a prepared graphics mock (for capturing render callback) via parameter.
 */
export async function createTestStudio(
  customGraphics?: any,
): Promise<TestStudioResult> {
  const graphicsImpl = customGraphics ?? mockGraphics();
  (require("@core/GraphicsManager") as any).GraphicsManager.mockImplementation(
    () => graphicsImpl,
  );
  const renderOrchestratorImpl = { update: jest.fn() };
  (
    require("@core/RenderOrchestrator") as any
  ).RenderOrchestrator.mockImplementation(() => renderOrchestratorImpl);
  const studio = new Studio();
  await studio.start();
  return {
    studio,
    graphics: graphicsImpl,
    renderOrchestrator: renderOrchestratorImpl,
  };
}
