import { World as ECSWorld } from "@core/World";
import { IStudio } from "@interfaces/IStudio";
import { RigidBodyPlugin } from "@plugins/rigid-body/index";
import { rigidBodyParameterSchema } from "@plugins/rigid-body/parameterSchema";
import { ForceApplicationSystem } from "@plugins/rigid-body/systems/ForceApplicationSystem";
import { InputSystem } from "@plugins/rigid-body/systems/InputSystem";
import { MetricsSamplerSystem } from "@plugins/rigid-body/systems/MetricsSamplerSystem";
import { PhysicsSystem } from "@plugins/rigid-body/systems/PhysicsSystem";
import { RigidBodyDebugSystem } from "@plugins/rigid-body/systems/RigidBodyDebugSystem";
import { PhysicsEngineAdapter } from "../PhysicsEngineAdapter";
import { createLogger, createMockPhysicsEngine, createMockWorld, createStudioStub } from "./helpers/testUtils";

describe("RigidBodyPlugin", () => {
  let plugin: RigidBodyPlugin;
  let mockECSWorld: jest.Mocked<ECSWorld>;
  let mockPhysicsEngine: jest.Mocked<PhysicsEngineAdapter>;
  let mockStudioContext: jest.Mocked<IStudio>;

  beforeEach(() => {
    mockECSWorld = createMockWorld();
    mockPhysicsEngine = createMockPhysicsEngine();
    const logger = createLogger();
    mockStudioContext = createStudioStub(mockECSWorld, mockPhysicsEngine, logger) as jest.Mocked<IStudio>;

    plugin = new RigidBodyPlugin(mockPhysicsEngine, mockECSWorld);
  });

  it("should return the correct plugin name", () => {
    expect(plugin.getName()).toBe("Rigid Body Plugin");
  });

  it("should lazily register systems with the ECS world in correct order", () => {
    // Before register no systems should exist
    expect(plugin.getSystems().length).toBe(0);
    const mockRapierWorld = {} as any;
    plugin.register(mockRapierWorld, mockStudioContext);
    const systems = plugin.getSystems();
    expect(systems.length).toBe(5);
    expect(systems[0]).toBeInstanceOf(ForceApplicationSystem);
    expect(systems[1]).toBeInstanceOf(PhysicsSystem);
    expect(systems[2]).toBeInstanceOf(RigidBodyDebugSystem);
    expect(systems[3]).toBeInstanceOf(MetricsSamplerSystem);
    expect(systems[4]).toBeInstanceOf(InputSystem);
    expect(mockECSWorld.addSystem).toHaveBeenCalledTimes(5);
    for (const s of systems) {
      expect(mockECSWorld.addSystem).toHaveBeenCalledWith(s);
    }
  });

  it("should return the rigid body parameter schema", () => {
    expect(plugin.getParameterSchema()).toEqual(rigidBodyParameterSchema);
  });
});
