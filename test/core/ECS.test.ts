import { World as PhysicsWorld } from '@dimforge/rapier3d-compat'; // Renamed to avoid conflict
import { System } from '../../src/core/System';
import { Entity } from '../../src/core/Entity';
import { Component } from '../../src/core/Component';
import { World } from '../../src/core/World'; // New import

// Mock Rapier's World for testing purposes
jest.mock('@dimforge/rapier3d-compat', () => ({
  World: jest.fn(() => ({
    step: jest.fn(),
  })),
}));

// Define a simple Component
class Position extends Component {
  x = 0;
  y = 0;
}

// Define a simple System
class MovementSystem extends System {
  execute(entities: Entity[], delta: number) {
    entities.forEach(entity => {
      const position = entity.getComponent(Position);
      if (position) {
        position.x += 1 * delta;
        position.y += 1 * delta;
      }
    });
  }
}

describe('ECS Core', () => {
  let physicsWorld: PhysicsWorld; // Renamed
  let movementSystem: MovementSystem;
  let ecsWorld: World; // New instance for ECS World

  beforeEach(() => {
    physicsWorld = new PhysicsWorld({ x: 0, y: 0, z: 0 }); // Mocked
    movementSystem = new MovementSystem();
    ecsWorld = new World(); // Initialize ECS World
  });

  it('should create an entity with a component', () => {
    const entity = new Entity();
    entity.addComponent(new Position());
    expect(entity.hasComponent(Position)).toBe(true);
    expect(entity.getComponent(Position)?.x).toBe(0);
  });

  it('should have a valid UUID as an id', () => {
    const entity = new Entity();
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[4][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    expect(entity.id).toMatch(uuidRegex);
  });

  it('should update component data through a system', () => {
    const entity = new Entity();
    entity.addComponent(new Position());

    const entities = [entity];
    movementSystem.execute(entities, 1);

    expect(entity.getComponent(Position)?.x).toBe(1);
    expect(entity.getComponent(Position)?.y).toBe(1);
  });

  // New tests for World class
  it('should add and retrieve entities', () => {
    const entity1 = new Entity();
    const entity2 = new Entity();
    ecsWorld.addEntity(entity1);
    ecsWorld.addEntity(entity2);
    expect(ecsWorld.getEntities().length).toBe(2);
    expect(ecsWorld.getEntities()).toContain(entity1);
    expect(ecsWorld.getEntities()).toContain(entity2);
  });

  it('should add and retrieve systems', () => {
    const system1 = new MovementSystem();
    ecsWorld.addSystem(system1);
    expect(ecsWorld.getSystems().length).toBe(1);
    expect(ecsWorld.getSystems()).toContain(system1);
  });

  it('should run systems on entities', () => {
    const entity = new Entity();
    entity.addComponent(new Position());
    ecsWorld.addEntity(entity);

    class MockSystem extends System {
      execute = jest.fn();
    }
    const mockSystem = new MockSystem();
    ecsWorld.addSystem(mockSystem);

    ecsWorld.run(1); // Run with delta time 1

    expect(mockSystem.execute).toHaveBeenCalledWith([entity], 1);
  });
});
