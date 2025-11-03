import { Studio } from "@studio/Studio";
import { createMockPhysicsEngine } from "./createMockPhysicsEngine";

/**
 * Shared Studio test harness to reduce duplication across UI & simulation tests.
 * Provides:
 *  - createTestStudio(): creates & starts a Studio instance with common mocks
 *  - mockBasicEnvironment(): injects DOM scaffolding required by various tests
 *
 * Intent: Replace per-file copy/paste of jest.mock blocks and DOM setup.
 * NOTE: We centralize the jest.mock() calls here; individual tests should import this module BEFORE importing other
 * Studio-related modules that rely on these mocks (import side-effect early).
 */

// Centralized jest mocks (executed once when this module loads)
jest.mock("@rendering/createRenderingContext", () => ({
  createRenderingContext: jest.fn().mockImplementation(() => ({
    scene: { children: [], add: jest.fn(), remove: jest.fn() },
    camera: {},
    renderer: { render: jest.fn() },
    selection: { select: jest.fn(), deselect: jest.fn() },
    effects: { flashCollision: jest.fn(), update: jest.fn() },
    registry: {
      get: jest.fn(),
      create: jest.fn((entry: any) => ({
        object: { userData: {}, type: "Mesh" },
        update: jest.fn(),
        setVisibility: jest.fn(),
        dispose: jest.fn(),
      })),
    },
    infrastructure: {},
  })),
}));

// Removed obsolete @core/PhysicsEngine mock – physics now injected via helper createMockPhysicsEngine()

jest.mock("@core/UIManager", () => ({
  UIManager: jest.fn().mockImplementation(() => ({
    setEntityCreationService: jest.fn(function (this: any, svc: any) {
      this.__creation = svc;
    }),
    createPhysicsObject: jest.fn(function (this: any, params: any) {
      if (!this.__creation) return undefined;
      return this.__creation.createPhysicsObject(params);
    }),
    // tweakpane folder API placeholders
    setupPluginSelection: jest.fn(),
    setupApplicationSettings: jest.fn(),
    setupSimulationControls: jest.fn(),
    setupPhysicsSettings: jest.fn(),
    setupControlPanelsAggregated: jest.fn(), // Missing method that was causing the bootstrap error
    updatePausedState: jest.fn(),
  })),
}));

jest.mock("@core/World", () => ({
  World: jest.fn().mockImplementation(() => {
    const entities: any[] = [];
    const systems: any[] = [];
    return {
      addEntity: jest.fn((e: any) => {
        entities.push(e);
      }),
      getEntities: jest.fn(() => entities),
      addSystem: jest.fn((s: any) => {
        systems.push(s);
      }),
      getSystems: jest.fn(() => systems),
      run: jest.fn(),
      clear: jest.fn(() => {
        entities.splice(0, entities.length);
      }),
    };
  }),
}));

jest.mock("@core/RenderOrchestrator", () => ({
  RenderOrchestrator: jest.fn().mockImplementation(() => ({
    update: jest.fn(),
    registerRenderer: jest.fn(function (this: any, renderer: any) {
      // store renderer so tests can trigger manual updates if desired
      this.__renderers = this.__renderers || [];
      this.__renderers.push(renderer);
    }),
  })),
}));

jest.mock("@core/VisibilityOrchestrator");

jest.mock("@core/PluginRegistry", () => ({
  PluginRegistry: jest.fn().mockImplementation(() => {
    const services: any[] = [];
    const plugins: any[] = [];
    return {
      registerGenerated: jest.fn(),
      autoRegisterPlugins: jest.fn().mockImplementation(async () => {
        // simulate rigid body plugin registration if available
      }),
      getPlugins: jest.fn(() => plugins),
      getEntityCreationServices: jest.fn(() => services),
      addService: (svc: any) => services.push(svc),
    };
  }),
}));

export interface TestStudioResult {
  studio: Studio;
  rendering: any; // RenderingContext mock
  renderOrchestrator: any;
}

export function mockRenderingContext(overrides: Partial<any> = {}) {
  const scene = {
    children: [] as any[],
    add(obj: any) {
      this.children.push(obj);
      obj.parent = this;
    },
    remove(obj: any) {
      const idx = this.children.indexOf(obj);
      if (idx >= 0) {
        this.children.splice(idx, 1);
      }
      obj.parent = undefined;
    },
  };
  return {
    scene,
    camera: { position: { set: jest.fn() } },
    renderer: { render: jest.fn() },
    selection: { select: jest.fn(), deselect: jest.fn() },
    effects: { flashCollision: jest.fn(), update: jest.fn() },
    registry: {
      get: jest.fn((id: string) => ({ position: { set: jest.fn() }, userData: {}, id })),
      create: jest.fn((entry: any) => ({
        object: { userData: {}, type: "Mesh", position: { set: jest.fn() } },
        update: jest.fn(),
        setVisibility: jest.fn(),
        dispose: jest.fn(),
      })),
    },
    infrastructure: {},
    ...overrides,
  };
}

// Deprecated - use mockRenderingContext
export function mockGraphics(overrides: Partial<any> = {}) {
  return mockRenderingContext(overrides);
}

export function mockBasicEnvironment() {
  // Provide minimal DOM scaffolding required by UIManager & panel features
  const container = document.createElement("div");
  container.id = "app";
  document.body.appendChild(container);
  return { container };
}

export async function createTestStudio(): Promise<TestStudioResult> {
  const rendering = mockRenderingContext();
  const physics = createMockPhysicsEngine();
  // Inject rendering context & physics
  const studio = new Studio(physics as any, undefined, rendering as any, { performanceStatsIntervalMs: 200 });
  await studio.start();
  const renderOrchestrator: any = studio.renderOrchestrator;

  return { studio, rendering, renderOrchestrator };
}
