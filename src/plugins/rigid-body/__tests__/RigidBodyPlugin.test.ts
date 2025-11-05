import { createMockServices, PluginTestHarness } from "@core/plugin-helpers/testing";
import { RigidBodyPlugin } from "@plugins/rigid-body/index";
import { rigidBodyParameterSchema } from "@plugins/rigid-body/parameterSchema";
import { ForceApplicationSystem } from "@plugins/rigid-body/systems/ForceApplicationSystem";
import { InputSystem } from "@plugins/rigid-body/systems/InputSystem";
import { MetricsSamplerSystem } from "@plugins/rigid-body/systems/MetricsSamplerSystem";
import { PhysicsSystem } from "@plugins/rigid-body/systems/PhysicsSystem";
import { RigidBodyDebugSystem } from "@plugins/rigid-body/systems/RigidBodyDebugSystem";

describe("RigidBodyPlugin", () => {
  // Task 39: RigidBodyPlugin migrated to BaseSimulationPlugin (369→263 lines, 29% reduction)
  let harness: PluginTestHarness;
  let plugin: RigidBodyPlugin;

  beforeEach(() => {
    const services = createMockServices({ mockPhysics: true });
    // Spy on world.addSystem to verify plugin registration
    jest.spyOn(services.world, "addSystem");
    plugin = new RigidBodyPlugin(services.physicsEngine!, services.world);
    harness = new PluginTestHarness(plugin, services.world, services, services.eventBus);
  });

  it("should return the correct plugin name", () => {
    expect(plugin.getName()).toBe("Rigid Body Plugin");
  });

  it("should lazily register systems with the ECS world in correct order", () => {
    // Before register no systems should exist
    expect(plugin.getSystems().length).toBe(0);
    const mockRapierWorld = {} as any;
    plugin.register(mockRapierWorld, harness.services.studio);
    const systems = plugin.getSystems();
    expect(systems.length).toBe(5);
    expect(systems[0]).toBeInstanceOf(ForceApplicationSystem);
    expect(systems[1]).toBeInstanceOf(PhysicsSystem);
    expect(systems[2]).toBeInstanceOf(RigidBodyDebugSystem);
    expect(systems[3]).toBeInstanceOf(MetricsSamplerSystem);
    expect(systems[4]).toBeInstanceOf(InputSystem);
    expect(harness.world.addSystem).toHaveBeenCalledTimes(5);
    for (const s of systems) {
      expect(harness.world.addSystem).toHaveBeenCalledWith(s);
    }
  });

  it("should return the rigid body parameter schema", () => {
    expect(plugin.getParameterSchema()).toEqual(rigidBodyParameterSchema);
  });
});
