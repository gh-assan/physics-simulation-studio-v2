import { World as ECSWorld } from "@core/World";
import { PhysicsEngineAdapter } from "../../PhysicsEngineAdapter";

export function createMockWorld(): jest.Mocked<ECSWorld> {
  return {
    addSystem: jest.fn(),
    getEntities: jest.fn().mockReturnValue([]),
    addEntity: jest.fn(),
    getSystems: jest.fn().mockReturnValue([]),
    run: jest.fn(),
  } as unknown as jest.Mocked<ECSWorld>;
}

export function createMockPhysicsEngine(): jest.Mocked<PhysicsEngineAdapter> {
  return {
    step: jest.fn(),
    getWorld: jest.fn(),
  } as unknown as jest.Mocked<PhysicsEngineAdapter>;
}

export function createLogger() {
  return { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
}

export function createStudioStub(world: any, physics: any, logger: any) {
  return {
    eventBus: {
      publish: jest.fn(),
      subscribe: jest.fn(),
      unsubscribe: jest.fn(),
      getDiagnostics: jest.fn().mockReturnValue({ subscribers: {} }),
    },
    graphics: {},
    physics,
    ui: {},
    logger,
    world,
    renderOrchestrator: { registerRenderer: jest.fn() },
  } as any;
}
