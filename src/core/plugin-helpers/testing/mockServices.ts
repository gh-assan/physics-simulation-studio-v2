import { World } from "@core/World";
import type { CoreServiceBag } from "@interfaces/ICoreServiceBag";

/**
 * Options for creating mock services
 */
export interface MockServicesOptions {
  /** Whether to mock the physics engine (default: true) */
  mockPhysics?: boolean;
  /** Whether to mock the rendering context (default: true) */
  mockRendering?: boolean;
  /** Custom world instance to use (creates new one if not provided) */
  world?: World;
  /** Custom event bus to use (creates mock if not provided) */
  eventBus?: any;
  /** Custom logger to use (creates mock if not provided) */
  logger?: any;
}

/**
 * Create a mock CoreServiceBag for testing plugins
 *
 * Automatically mocks all required services with sensible defaults.
 * All mocks use Jest mock functions for easy verification.
 *
 * @param options - Configuration options for the mock services
 * @returns Mock CoreServiceBag ready for plugin testing
 *
 * @example
 * ```typescript
 * const services = createMockServices();
 * const plugin = new MyPlugin();
 * plugin.registerWithServices(services);
 *
 * expect(services.world.addSystem).toHaveBeenCalled();
 * ```
 *
 * @example
 * ```typescript
 * // With custom world and no physics
 * const myWorld = new World();
 * const services = createMockServices({
 *   world: myWorld,
 *   mockPhysics: false
 * });
 * ```
 */
export function createMockServices(options: MockServicesOptions = {}): CoreServiceBag {
  const { mockPhysics = true, mockRendering = true, world = new World(), eventBus = createMockEventBus(), logger = createMockLogger() } = options;

  const mockRenderingContext: any = mockRendering
    ? {
        scene: {
          add: jest.fn(),
          remove: jest.fn(),
        },
        registry: {
          create: jest.fn((opts: any) => ({
            id: opts.id || `handle-${Math.random()}`,
            object: opts.object,
          })),
          findBySource: jest.fn(() => null),
          destroy: jest.fn(),
          get: jest.fn(),
        },
        geometry: {
          acquire: jest.fn(() => ({
            dispose: jest.fn(),
          })),
        },
        materials: {
          create: jest.fn(() => ({
            dispose: jest.fn(),
          })),
        },
        infrastructure: {
          ensureInfrastructure: jest.fn(),
        },
      }
    : undefined;

  const mockPhysicsEngine: any = mockPhysics
    ? {
        step: jest.fn(),
        getWorld: jest.fn(),
        getGravity: jest.fn(() => ({ x: 0, y: -9.81, z: 0 })),
        setGravity: jest.fn(),
        addRigidBody: jest.fn(),
        removeRigidBody: jest.fn(),
      }
    : undefined;

  const mockStudio: any = {
    world,
    eventBus,
    logger,
    renderOrchestrator: {
      registerRenderer: jest.fn(),
      unregisterRenderer: jest.fn(),
    },
    graphics: mockRenderingContext
      ? {
          getRenderingContext: jest.fn(() => mockRenderingContext),
        }
      : undefined,
    physics: mockPhysicsEngine,
  };

  const bag: CoreServiceBag = {
    world,
    eventBus,
    logger,
    renderingContext: mockRenderingContext,
    physicsEngine: mockPhysicsEngine,
    studio: mockStudio,
    runtimeLoops: [],
    controlPanelProviders: [],
    scheduler: {
      register: jest.fn(),
      unregister: jest.fn(),
      tick: jest.fn(),
      initAll: jest.fn(async () => {}),
      shutdownAll: jest.fn(async () => {}),
      setEventBus: jest.fn(),
      getDiagnostics: jest.fn(() => ({ loops: [] })),
    },
  };

  return bag;
}

/**
 * Create a mock event bus with subscribe/publish methods
 * @internal
 */
function createMockEventBus(): any {
  const subscriptions = new Map<string, Set<Function>>();

  return {
    subscribe: jest.fn((event: string, handler: Function) => {
      if (!subscriptions.has(event)) {
        subscriptions.set(event, new Set());
      }
      subscriptions.get(event)!.add(handler);
    }),
    unsubscribe: jest.fn((event: string, handler: Function) => {
      subscriptions.get(event)?.delete(handler);
    }),
    publish: jest.fn((event: string, payload: any) => {
      const handlers = subscriptions.get(event);
      if (handlers) {
        for (const handler of handlers) {
          handler(payload);
        }
      }
    }),
    clear: jest.fn(() => {
      subscriptions.clear();
    }),
    _subscriptions: subscriptions, // For testing
  };
}

/**
 * Create a mock logger with info/warn/error methods
 * @internal
 */
function createMockLogger(): any {
  return {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  };
}
