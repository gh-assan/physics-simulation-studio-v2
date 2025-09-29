import { IPhysicsEngine } from "@interfaces/IPhysicsEngine";

export function createMockPhysicsEngine(overrides: Partial<IPhysicsEngine & { getGravity?: () => any; setGravity?: (g: any) => void }> = {}): IPhysicsEngine {
  let timestep = 1 / 60;
  const worldHandle = {};
  let gravity = { x: 0, y: -9.81, z: 0 };
  const mock: any = {
    init: jest.fn().mockResolvedValue(undefined),
    isInitialized: jest.fn(() => true),
    getWorldHandle: jest.fn(() => worldHandle),
    step: jest.fn(),
    setTimestep: jest.fn((v: number) => {
      timestep = v;
    }),
    getTimestep: jest.fn(() => timestep),
    getGravity: jest.fn(() => gravity),
    setGravity: jest.fn((g: any) => {
      gravity = g;
    }),
    ...overrides,
  };
  return mock as IPhysicsEngine;
}
