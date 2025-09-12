import { PhysicsEngine } from '../../src/core/PhysicsEngine';
import { IPhysicsEngine } from '../../src/interfaces/IPhysicsEngine';

jest.mock('@dimforge/rapier3d-compat', () => ({
  World: jest.fn(() => ({
    step: jest.fn(),
  })),
}));

describe('PhysicsEngine', () => {
  let physicsEngine: IPhysicsEngine;

  beforeEach(() => {
    physicsEngine = new PhysicsEngine();
  });

  it('should be initialized', () => {
    expect(physicsEngine).toBeDefined();
  });
});
