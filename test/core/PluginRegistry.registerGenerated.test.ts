// Jest globals are available automatically; explicit import caused lint error.

import { PluginRegistry } from "@core/PluginRegistry";
import { World } from "@dimforge/rapier3d-compat";
import { IPluginDescriptor } from "@interfaces/IPluginDescriptor";
import { PhysicsEngineAdapter } from "@plugins/rigid-body/PhysicsEngineAdapter";
import { Studio } from "@studio/Studio";

// This test will fail until registerGenerated is implemented.

describe("PluginRegistry.registerGenerated", () => {
  it("registers provided descriptors and exposes plugins & services", () => {
    const studio = new Studio();
    // Initialize physics engine before accessing world (was previously uninitialized, causing error)
    return studio.physics.init().then(() => {
      const registry = new PluginRegistry(studio, studio.physics.getWorldHandle());

      const fakePlugin = {
        getName: () => "Fake Plugin",
        register: () => {
          /* no-op */
        },
        getSystems: () => [],
        getParameterSchema: () => null,
        getEntityCreationService: () => null,
      };

      const descriptors: IPluginDescriptor[] = [
        {
          id: "fake",
          displayName: "Fake",
          exportName: "FakePlugin",
          // No need for empty destructured parameter; factory receives context but we ignore it here.
          factory: () => fakePlugin as any,
        },
      ];

      registry.registerGenerated(descriptors);

      const plugins = registry.getPlugins();
      expect(plugins.length).toBe(1);
      expect(plugins[0].getName()).toBe("Fake Plugin");
      const services = registry.getEntityCreationServices();
      expect(Array.isArray(services)).toBe(true);
    });
  });
});
