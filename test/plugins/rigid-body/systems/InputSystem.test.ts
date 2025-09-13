import { InputSystem } from '../../../../src/plugins/rigid-body/systems/InputSystem';
import { World } from '../../../../src/core/World';
import { Entity } from '../../../../src/core/Entity';
import { PhysicsBody } from '../../../../src/plugins/rigid-body/components/PhysicsBody';

// Mock the World class
jest.mock('../../../../src/core/World');

describe('InputSystem', () => {
  let world: jest.Mocked<World>;
  let inputSystem: InputSystem;

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();

    // Create a mock instance of World
    world = new World() as jest.Mocked<World>;
    world.getEntities.mockReturnValue([]);

    inputSystem = new InputSystem(world);
  });

  it('should apply a force to a physics body when input is received', () => {
    const mockRapierBody = {
      applyImpulse: jest.fn(),
    };
    const entity = new Entity();
    entity.addComponent(new PhysicsBody(1, 0.5, 0.1, mockRapierBody));

    world.getEntities.mockReturnValue([entity]);

    // Simulate input (e.g., pressing a key)
    inputSystem.handleInput('moveForward');

    expect(mockRapierBody.applyImpulse).toHaveBeenCalledWith({ x: 0, y: 0, z: -0.1 }, true);
  });
});
