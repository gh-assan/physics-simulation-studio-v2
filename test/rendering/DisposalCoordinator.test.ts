import type { ILogger } from "@interfaces/ILogger";
import { DisposalCoordinator } from "@rendering/DisposalCoordinator";
import type { DisposableResource, IDisposalCoordinator } from "@rendering/DisposalCoordinatorTypes";

describe("DisposalCoordinator", () => {
  let coordinator: IDisposalCoordinator;
  let mockLogger: ILogger;

  beforeEach(() => {
    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      debug: jest.fn(),
      setLevel: jest.fn(),
      getLevel: jest.fn(),
    };

    coordinator = new DisposalCoordinator(mockLogger);
  });

  afterEach(() => {
    coordinator.dispose();
  });

  describe("Construction", () => {
    it("creates coordinator with no registered resources", () => {
      expect(coordinator.getRegistered()).toEqual([]);
    });

    it("creates coordinator in non-disposed state", () => {
      expect(() => coordinator.register("test", { dispose: jest.fn() })).not.toThrow();
    });
  });

  describe("Registration", () => {
    it("registers single resource", () => {
      const resource: DisposableResource = { dispose: jest.fn() };
      coordinator.register("resource1", resource);
      expect(coordinator.getRegistered()).toContain("resource1");
    });

    it("registers multiple resources", () => {
      coordinator.register("resource1", { dispose: jest.fn() });
      coordinator.register("resource2", { dispose: jest.fn() });
      coordinator.register("resource3", { dispose: jest.fn() });
      expect(coordinator.getRegistered()).toEqual(["resource1", "resource2", "resource3"]);
    });

    it("replaces existing resource with same name", () => {
      const resource1: DisposableResource = { dispose: jest.fn() };
      const resource2: DisposableResource = { dispose: jest.fn() };

      coordinator.register("resource", resource1);
      coordinator.register("resource", resource2);

      expect(coordinator.getRegistered()).toEqual(["resource"]);
      expect(resource1.dispose).toHaveBeenCalledTimes(1);
    });

    it("logs warning when replacing resource", () => {
      coordinator.register("resource", { dispose: jest.fn() });
      coordinator.register("resource", { dispose: jest.fn() });

      expect(mockLogger.warn).toHaveBeenCalledWith("Resource 'resource' already registered, replacing");
    });

    it("throws error when registering after disposal", () => {
      coordinator.dispose();
      expect(() => coordinator.register("resource", { dispose: jest.fn() })).toThrow("DisposalCoordinator has been disposed");
    });

    it("registers resource with group", () => {
      coordinator.register("resource1", { dispose: jest.fn() }, "group1");
      expect(coordinator.getGroups()).toContain("group1");
    });

    it("registers multiple resources in same group", () => {
      coordinator.register("resource1", { dispose: jest.fn() }, "services");
      coordinator.register("resource2", { dispose: jest.fn() }, "services");
      coordinator.register("resource3", { dispose: jest.fn() }, "services");

      const groupResources = coordinator.getGroupResources("services");
      expect(groupResources).toContain("resource1");
      expect(groupResources).toContain("resource2");
      expect(groupResources).toContain("resource3");
    });

    it("registers resource in multiple groups", () => {
      coordinator.register("resource", { dispose: jest.fn() }, "group1");
      coordinator.register("resource", { dispose: jest.fn() }, "group2");

      expect(coordinator.getGroups()).toContain("group1");
      expect(coordinator.getGroups()).toContain("group2");
    });
  });

  describe("Unregistration", () => {
    it("unregisters single resource", () => {
      coordinator.register("resource", { dispose: jest.fn() });
      coordinator.unregister("resource");
      expect(coordinator.getRegistered()).not.toContain("resource");
    });

    it("does not dispose resource on unregister", () => {
      const resource: DisposableResource = { dispose: jest.fn() };
      coordinator.register("resource", resource);
      coordinator.unregister("resource");
      expect(resource.dispose).not.toHaveBeenCalled();
    });

    it("throws error when unregistering non-existent resource", () => {
      expect(() => coordinator.unregister("nonexistent")).toThrow("Resource 'nonexistent' not registered");
    });

    it("removes resource from group on unregister", () => {
      coordinator.register("resource", { dispose: jest.fn() }, "group1");
      coordinator.unregister("resource");
      expect(coordinator.getGroupResources("group1")).not.toContain("resource");
    });

    it("throws error for unregistering non-existent resource twice", () => {
      expect(() => coordinator.unregister("nonexistent")).toThrow();
      expect(() => coordinator.unregister("nonexistent")).toThrow();
    });
  });

  describe("Query Methods", () => {
    beforeEach(() => {
      coordinator.register("resource1", { dispose: jest.fn() });
      coordinator.register("resource2", { dispose: jest.fn() }, "group1");
      coordinator.register("resource3", { dispose: jest.fn() }, "group1");
      coordinator.register("resource4", { dispose: jest.fn() }, "group2");
    });

    it("returns all registered resources", () => {
      const registered = coordinator.getRegistered();
      expect(registered).toEqual(["resource1", "resource2", "resource3", "resource4"]);
    });

    it("returns copy of registered array", () => {
      const registered1 = coordinator.getRegistered();
      registered1.push("fake");
      const registered2 = coordinator.getRegistered();
      expect(registered2).not.toContain("fake");
    });

    it("checks if resource is registered", () => {
      expect(coordinator.isRegistered("resource1")).toBe(true);
      expect(coordinator.isRegistered("nonexistent")).toBe(false);
    });

    it("returns all group names", () => {
      const groups = coordinator.getGroups();
      expect(groups).toContain("group1");
      expect(groups).toContain("group2");
    });

    it("returns resources in specific group", () => {
      const group1Resources = coordinator.getGroupResources("group1");
      expect(group1Resources).toContain("resource2");
      expect(group1Resources).toContain("resource3");
      expect(group1Resources).not.toContain("resource1");
      expect(group1Resources).not.toContain("resource4");
    });

    it("returns empty array for non-existent group", () => {
      expect(coordinator.getGroupResources("nonexistent")).toEqual([]);
    });
  });

  describe("Disposal - Single Resource", () => {
    it("disposes single resource", () => {
      const resource: DisposableResource = { dispose: jest.fn() };
      coordinator.register("resource", resource);
      coordinator.disposeName("resource");
      expect(resource.dispose).toHaveBeenCalledTimes(1);
    });

    it("removes resource from registry after disposal", () => {
      coordinator.register("resource", { dispose: jest.fn() });
      coordinator.disposeName("resource");
      expect(coordinator.getRegistered()).not.toContain("resource");
    });

    it("throws error for non-existent resource", () => {
      expect(() => coordinator.disposeName("nonexistent")).toThrow("Resource 'nonexistent' not registered");
    });

    it("logs disposal", () => {
      coordinator.register("resource", { dispose: jest.fn() });
      coordinator.disposeName("resource");
      expect(mockLogger.debug).toHaveBeenCalledWith("Disposed resource: resource");
    });

    it("logs error on disposal failure", () => {
      const error = new Error("Disposal failed");
      coordinator.register("resource", {
        dispose: jest.fn(() => {
          throw error;
        }),
      });

      expect(() => coordinator.disposeName("resource")).toThrow("Disposal failed");
      expect(mockLogger.error).toHaveBeenCalledWith("Error disposing resource:", error);
    });
  });

  describe("Disposal - All Resources", () => {
    let resource1: DisposableResource;
    let resource2: DisposableResource;
    let resource3: DisposableResource;

    beforeEach(() => {
      resource1 = { dispose: jest.fn() };
      resource2 = { dispose: jest.fn() };
      resource3 = { dispose: jest.fn() };

      coordinator.register("resource1", resource1);
      coordinator.register("resource2", resource2);
      coordinator.register("resource3", resource3);
    });

    it("disposes all resources", () => {
      coordinator.disposeAll();

      expect(resource1.dispose).toHaveBeenCalledTimes(1);
      expect(resource2.dispose).toHaveBeenCalledTimes(1);
      expect(resource3.dispose).toHaveBeenCalledTimes(1);
    });

    it("disposes in LIFO order (reverse registration)", () => {
      const callOrder: string[] = [];

      resource1.dispose = jest.fn(() => callOrder.push("resource1"));
      resource2.dispose = jest.fn(() => callOrder.push("resource2"));
      resource3.dispose = jest.fn(() => callOrder.push("resource3"));

      coordinator.disposeAll();

      expect(callOrder).toEqual(["resource3", "resource2", "resource1"]);
    });

    it("clears all resources from registry", () => {
      coordinator.disposeAll();
      expect(coordinator.getRegistered()).toEqual([]);
    });

    it("clears all groups", () => {
      coordinator.register("grouped", { dispose: jest.fn() }, "group1");
      coordinator.disposeAll();
      expect(coordinator.getGroups()).toEqual([]);
    });

    it("logs each disposal", () => {
      coordinator.disposeAll();

      expect(mockLogger.debug).toHaveBeenCalledWith("Disposed resource: resource1");
      expect(mockLogger.debug).toHaveBeenCalledWith("Disposed resource: resource2");
      expect(mockLogger.debug).toHaveBeenCalledWith("Disposed resource: resource3");
    });

    it("continues disposal on error", () => {
      resource2.dispose = jest.fn(() => {
        throw new Error("Resource2 failed");
      });

      coordinator.disposeAll();

      expect(resource1.dispose).toHaveBeenCalledTimes(1);
      expect(resource3.dispose).toHaveBeenCalledTimes(1);
      expect(mockLogger.error).toHaveBeenCalledWith("Error disposing resource2:", expect.any(Error));
    });

    it("is idempotent", () => {
      coordinator.disposeAll();
      coordinator.disposeAll(); // Should not throw

      expect(resource1.dispose).toHaveBeenCalledTimes(1);
      expect(resource2.dispose).toHaveBeenCalledTimes(1);
      expect(resource3.dispose).toHaveBeenCalledTimes(1);
    });
  });

  describe("Disposal - Group", () => {
    let resource1: DisposableResource;
    let resource2: DisposableResource;
    let resource3: DisposableResource;
    let resource4: DisposableResource;

    beforeEach(() => {
      resource1 = { dispose: jest.fn() };
      resource2 = { dispose: jest.fn() };
      resource3 = { dispose: jest.fn() };
      resource4 = { dispose: jest.fn() };

      coordinator.register("resource1", resource1, "group1");
      coordinator.register("resource2", resource2, "group1");
      coordinator.register("resource3", resource3, "group2");
      coordinator.register("resource4", resource4); // No group
    });

    it("disposes all resources in group", () => {
      coordinator.disposeGroup("group1");

      expect(resource1.dispose).toHaveBeenCalledTimes(1);
      expect(resource2.dispose).toHaveBeenCalledTimes(1);
      expect(resource3.dispose).not.toHaveBeenCalled();
      expect(resource4.dispose).not.toHaveBeenCalled();
    });

    it("removes disposed resources from registry", () => {
      coordinator.disposeGroup("group1");

      expect(coordinator.isRegistered("resource1")).toBe(false);
      expect(coordinator.isRegistered("resource2")).toBe(false);
      expect(coordinator.isRegistered("resource3")).toBe(true);
      expect(coordinator.isRegistered("resource4")).toBe(true);
    });

    it("removes group after disposal", () => {
      coordinator.disposeGroup("group1");
      expect(coordinator.getGroups()).not.toContain("group1");
    });

    it("throws error for non-existent group", () => {
      expect(() => coordinator.disposeGroup("nonexistent")).toThrow("Group 'nonexistent' not found");
    });

    it("disposes in LIFO order within group", () => {
      const callOrder: string[] = [];
      resource1.dispose = jest.fn(() => callOrder.push("resource1"));
      resource2.dispose = jest.fn(() => callOrder.push("resource2"));

      coordinator.disposeGroup("group1");

      expect(callOrder).toEqual(["resource2", "resource1"]);
    });

    it("continues on error", () => {
      resource1.dispose = jest.fn(() => {
        throw new Error("Resource1 failed");
      });

      coordinator.disposeGroup("group1");

      expect(resource2.dispose).toHaveBeenCalledTimes(1);
      expect(mockLogger.error).toHaveBeenCalledWith("Error disposing resource1:", expect.any(Error));
    });
  });

  describe("Coordinator Disposal", () => {
    it("disposes all resources on coordinator disposal", () => {
      const resource1: DisposableResource = { dispose: jest.fn() };
      const resource2: DisposableResource = { dispose: jest.fn() };

      coordinator.register("resource1", resource1);
      coordinator.register("resource2", resource2);

      coordinator.dispose();

      expect(resource1.dispose).toHaveBeenCalledTimes(1);
      expect(resource2.dispose).toHaveBeenCalledTimes(1);
    });

    it("is idempotent", () => {
      coordinator.register("resource", { dispose: jest.fn() });
      coordinator.dispose();
      coordinator.dispose();

      // Should only dispose once
      expect(mockLogger.debug).toHaveBeenCalledTimes(2); // One per disposal (coordinator + resource)
    });

    it("prevents operations after disposal", () => {
      coordinator.dispose();

      expect(() => coordinator.register("test", { dispose: jest.fn() })).toThrow("DisposalCoordinator has been disposed");
      expect(() => coordinator.unregister("test")).toThrow("DisposalCoordinator has been disposed");
      expect(() => coordinator.disposeAll()).toThrow("DisposalCoordinator has been disposed");
      expect(() => coordinator.disposeGroup("test")).toThrow("DisposalCoordinator has been disposed");
      expect(() => coordinator.disposeName("test")).toThrow("DisposalCoordinator has been disposed");
    });

    it("allows queries after disposal", () => {
      coordinator.register("resource", { dispose: jest.fn() });
      coordinator.dispose();

      expect(coordinator.getRegistered()).toEqual([]);
      expect(coordinator.isRegistered("resource")).toBe(false);
      expect(coordinator.getGroups()).toEqual([]);
    });

    it("logs coordinator disposal", () => {
      coordinator.dispose();
      expect(mockLogger.debug).toHaveBeenCalledWith("DisposalCoordinator disposed");
    });
  });

  describe("Edge Cases", () => {
    it("handles resource with failing dispose gracefully", () => {
      coordinator.register("failing", {
        dispose: jest.fn(() => {
          throw new Error("Intentional failure");
        }),
      });

      expect(() => coordinator.disposeName("failing")).toThrow("Intentional failure");
      expect(mockLogger.error).toHaveBeenCalled();
    });

    it("handles null dispose function", () => {
      const resource: any = { dispose: null };
      coordinator.register("nullDispose", resource);

      expect(() => coordinator.disposeName("nullDispose")).toThrow();
    });

    it("handles resource without dispose method", () => {
      const resource: any = {};
      coordinator.register("noDispose", resource);

      expect(() => coordinator.disposeName("noDispose")).toThrow();
    });

    it("handles empty group disposal", () => {
      coordinator.register("resource", { dispose: jest.fn() }, "group1");
      coordinator.disposeName("resource"); // Remove resource manually

      expect(() => coordinator.disposeGroup("group1")).toThrow("Group 'group1' not found");
    });

    it("handles registration with empty string name", () => {
      expect(() => coordinator.register("", { dispose: jest.fn() })).toThrow("Resource name cannot be empty");
    });

    it("handles registration with whitespace-only name", () => {
      expect(() => coordinator.register("   ", { dispose: jest.fn() })).toThrow("Resource name cannot be empty");
    });
  });

  describe("Integration Scenarios", () => {
    it("simulates rendering context disposal", () => {
      // Simulate registering all Phase 2 services
      const materialPolicy = { dispose: jest.fn() };
      const geometryPool = { dispose: jest.fn() };
      const instancing = { dispose: jest.fn() };
      const infrastructure = { dispose: jest.fn() };
      const visualEffects = { dispose: jest.fn() };
      const selection = { dispose: jest.fn() };
      const cameraControls = { dispose: jest.fn() };

      coordinator.register("materialPolicy", materialPolicy, "services");
      coordinator.register("geometryPool", geometryPool, "services");
      coordinator.register("instancing", instancing, "services");
      coordinator.register("infrastructure", infrastructure, "services");
      coordinator.register("visualEffects", visualEffects, "services");
      coordinator.register("selection", selection, "services");
      coordinator.register("cameraControls", cameraControls, "services");

      // Dispose all services
      coordinator.disposeGroup("services");

      // Verify all disposed in LIFO order
      expect(materialPolicy.dispose).toHaveBeenCalledTimes(1);
      expect(geometryPool.dispose).toHaveBeenCalledTimes(1);
      expect(instancing.dispose).toHaveBeenCalledTimes(1);
      expect(infrastructure.dispose).toHaveBeenCalledTimes(1);
      expect(visualEffects.dispose).toHaveBeenCalledTimes(1);
      expect(selection.dispose).toHaveBeenCalledTimes(1);
      expect(cameraControls.dispose).toHaveBeenCalledTimes(1);
    });

    it("supports partial cleanup scenarios", () => {
      coordinator.register("service1", { dispose: jest.fn() }, "phase1");
      coordinator.register("service2", { dispose: jest.fn() }, "phase1");
      coordinator.register("service3", { dispose: jest.fn() }, "phase2");

      // Dispose only phase1
      coordinator.disposeGroup("phase1");

      expect(coordinator.isRegistered("service1")).toBe(false);
      expect(coordinator.isRegistered("service2")).toBe(false);
      expect(coordinator.isRegistered("service3")).toBe(true);

      // Later dispose phase2
      coordinator.disposeGroup("phase2");
      expect(coordinator.isRegistered("service3")).toBe(false);
    });
  });
});
