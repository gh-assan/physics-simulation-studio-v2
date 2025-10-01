import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { EVT_RUNTIME_INPUT_COMMAND } from "@core/runtimeEvents";
import { World } from "@core/World";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { InputSystem } from "@plugins/rigid-body/systems/InputSystem";

// Mock the World class
jest.mock("@core/World");

describe("InputSystem", () => {
  let world: jest.Mocked<World>;
  let inputSystem: InputSystem;
  let eventBus: ApplicationEventBus;

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();

    // Create a mock instance of World
    world = new World() as jest.Mocked<World>;
    world.getEntities.mockReturnValue([]);

    eventBus = new ApplicationEventBus();
    inputSystem = new InputSystem(world, eventBus);
  });

  it("should apply a force to a physics body when input is received directly", () => {
    const mockRapierBody = {
      applyImpulse: jest.fn(),
    };
    const entity = new Entity();
    entity.addComponent(new PhysicsBody(1, 0.5, 0.1, mockRapierBody));

    world.getEntities.mockReturnValue([entity]);

    // Simulate input (e.g., pressing a key)
    inputSystem.handleInput("moveForward");

    expect(mockRapierBody.applyImpulse).toHaveBeenCalledWith({ x: 0, y: 0, z: -0.1 }, true);
  });

  it("should apply a force when a runtime-input-command event is published", () => {
    const mockRapierBody = { applyImpulse: jest.fn() };
    const entity = new Entity();
    entity.addComponent(new PhysicsBody(1, 0.5, 0.1, mockRapierBody));
    world.getEntities.mockReturnValue([entity]);
    eventBus.publish(EVT_RUNTIME_INPUT_COMMAND, { command: "moveForward" });
    expect(mockRapierBody.applyImpulse).toHaveBeenCalledWith({ x: 0, y: 0, z: -0.1 }, true);
  });
});
