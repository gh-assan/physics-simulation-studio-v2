import { PhysicsSystem } from '@plugins/rigid-body/systems/PhysicsSystem';
import { PhysicsEngine } from '@core/PhysicsEngine';
import { World } from '@core/World';
import { Entity } from '@core/Entity';
import { System } from '@core/System';

describe('PhysicsSystem', () => {
  let physicsEngine: PhysicsEngine;
  let world: World;
  let physicsSystem: PhysicsSystem;

  beforeEach(() => {
    physicsEngine = {
      step: jest.fn(),
      getWorld: jest.fn(),
    } as unknown as PhysicsEngine; // Cast to unknown first to bypass private property checks

    world = {
      addEntity: jest.fn(),
      getEntities: jest.fn().mockReturnValue([]),
      addSystem: jest.fn(),
      getSystems: jest.fn().mockReturnValue([]),
      run: jest.fn(),
    } as unknown as World; // Cast to unknown first to bypass private property checks

    physicsSystem = new PhysicsSystem(physicsEngine, world);
  });

  it('should call physicsEngine.step on system update', () => {
    physicsSystem.update(16);
    expect(physicsEngine.step).toHaveBeenCalled();
  });
});
