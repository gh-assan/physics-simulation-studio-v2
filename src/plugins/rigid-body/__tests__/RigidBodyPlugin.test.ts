import { PhysicsEngine } from '@core/PhysicsEngine';
import { World as ECSWorld } from '@core/World';
import { IApplicationEventBus, IStudioEventMap } from '@interfaces/IApplicationEventBus';
import { IGraphicsManager } from '@interfaces/IGraphicsManager';
import { ILogger } from '@interfaces/ILogger';
import { IStudio } from '@interfaces/IStudio';
import { IUIManager } from '@interfaces/IUIManager';
import { RigidBodyPlugin } from '@plugins/rigid-body/index';
import { rigidBodyParameterSchema } from '@plugins/rigid-body/parameterSchema';
import { InputSystem } from '@plugins/rigid-body/systems/InputSystem';
import { PhysicsSystem } from '@plugins/rigid-body/systems/PhysicsSystem';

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
      eventBus: {} as jest.Mocked<IApplicationEventBus<IStudioEventMap>>,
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
