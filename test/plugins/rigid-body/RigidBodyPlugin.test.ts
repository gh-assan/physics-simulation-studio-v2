import { RigidBodyPlugin } from '../../../src/plugins/rigid-body/index';
import { PhysicsSystem } from '../../../src/plugins/rigid-body/systems/PhysicsSystem';
import { InputSystem } from '../../../src/plugins/rigid-body/systems/InputSystem';
import { rigidBodyParameterSchema } from '../../../src/plugins/rigid-body/parameterSchema';
import { World as ECSWorld } from '../../../src/core/World';
import { PhysicsEngine } from '../../../src/core/PhysicsEngine';
import { IStudio } from '../../../src/interfaces/IStudio';
import { IApplicationEventBus } from '../../../src/interfaces/IApplicationEventBus';
import { IGraphicsManager } from '../../../src/interfaces/IGraphicsManager';
import { IUIManager } from '../../../src/interfaces/IUIManager';
import { ILogger } from '../../../src/interfaces/ILogger';

describe('RigidBodyPlugin', () => {
  let plugin: RigidBodyPlugin;
  let mockECSWorld: jest.Mocked<ECSWorld>;
  let mockPhysicsEngine: jest.Mocked<PhysicsEngine>;
  let mockStudioContext: jest.Mocked<IStudio>;

  beforeEach(() => {
    mockECSWorld = {
      addSystem: jest.fn(),
      getEntities: jest.fn().mockReturnValue([]),
      addEntity: jest.fn(),
      getSystems: jest.fn().mockReturnValue([]),
      run: jest.fn(),
    } as unknown as jest.Mocked<ECSWorld>;

    mockPhysicsEngine = {
      step: jest.fn(),
      getWorld: jest.fn(),
    } as unknown as jest.Mocked<PhysicsEngine>;

    mockStudioContext = {
      eventBus: {} as jest.Mocked<IApplicationEventBus>,
      graphics: {} as jest.Mocked<IGraphicsManager>,
      physics: mockPhysicsEngine,
      ui: {} as jest.Mocked<IUIManager>,
      logger: {} as jest.Mocked<ILogger>,
      world: mockECSWorld, // Add the ECS world to the context
    } as jest.Mocked<IStudio>;

    plugin = new RigidBodyPlugin(mockPhysicsEngine, mockECSWorld);
  });

  it('should return the correct plugin name', () => {
    expect(plugin.getName()).toBe('Rigid Body Plugin');
  });

  it('should register systems with the ECS world', () => {
    // Mock the Rapier World for the register method
    const mockRapierWorld = {} as any;
    plugin.register(mockRapierWorld, mockStudioContext);
    const systems = plugin.getSystems();
    expect(systems.length).toBe(2);
    expect(systems[0]).toBeInstanceOf(PhysicsSystem);
    expect(systems[1]).toBeInstanceOf(InputSystem);
    expect(mockECSWorld.addSystem).toHaveBeenCalledTimes(2);
    expect(mockECSWorld.addSystem).toHaveBeenCalledWith(systems[0]);
    expect(mockECSWorld.addSystem).toHaveBeenCalledWith(systems[1]);
  });

  it('should return the rigid body parameter schema', () => {
    expect(plugin.getParameterSchema()).toEqual(rigidBodyParameterSchema);
  });
});
