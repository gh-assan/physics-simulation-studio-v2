import type { ILogger } from "@interfaces/ILogger";
import { DisposalCoordinator } from "@rendering/DisposalCoordinator";
import type { DisposableResource, IDisposalCoordinator } from "@rendering/DisposalCoordinatorTypes";
import {
  createFailingResource,
  createMockResource,
  createTrackedResource,
  expectDisposalOrder,
  expectNotRegistered,
  expectRegistered,
  expectResourceDisposed,
  expectResourceNotDisposed,
} from "@test/helpers/renderers/disposalHelpers";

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
      coordinator.register("resource1", createMockResource());
      expect(coordinator.getRegistered()).toContain("resource1");
    });

    it("registers multiple resources", () => {
      coordinator.register("resource1", createMockResource());
      coordinator.register("resource2", createMockResource());
      coordinator.register("resource3", createMockResource());
      expect(coordinator.getRegistered()).toEqual(["resource1", "resource2", "resource3"]);
    });

    it("replaces existing resource with same name", () => {
      const resource1 = createMockResource();
      const resource2 = createMockResource();

      coordinator.register("resource", resource1);
      coordinator.register("resource", resource2);

      expect(coordinator.getRegistered()).toEqual(["resource"]);
      expectResourceDisposed(resource1);
    });

    it("logs warning when replacing resource", () => {
      coordinator.register("resource", createMockResource());
      coordinator.register("resource", createMockResource());

      expect(mockLogger.warn).toHaveBeenCalledWith("Resource 'resource' already registered, replacing");
    });

    it("throws error when registering after disposal", () => {
      coordinator.dispose();
      expect(() => coordinator.register("resource", createMockResource())).toThrow("DisposalCoordinator has been disposed");
    });

    it("registers resource with group", () => {
      coordinator.register("resource1", createMockResource(), "group1");
      expect(coordinator.getGroups()).toContain("group1");
    });

    it("registers multiple resources in same group", () => {
      coordinator.register("resource1", createMockResource(), "services");
      coordinator.register("resource2", createMockResource(), "services");
      coordinator.register("resource3", createMockResource(), "services");

      const groupResources = coordinator.getGroupResources("services");
      expect(groupResources).toContain("resource1");
      expect(groupResources).toContain("resource2");
      expect(groupResources).toContain("resource3");
    });

    it("registers resource in multiple groups", () => {
      coordinator.register("resource", createMockResource(), "group1");
      coordinator.register("resource", createMockResource(), "group2");

      expect(coordinator.getGroups()).toContain("group1");
      expect(coordinator.getGroups()).toContain("group2");
    });
  });

  describe("Unregistration", () => {
    it("unregisters single resource", () => {
      coordinator.register("resource", createMockResource());
      coordinator.unregister("resource");
      expect(coordinator.getRegistered()).not.toContain("resource");
    });

    it("does not dispose resource on unregister", () => {
      const resource = createMockResource();
      coordinator.register("resource", resource);
      coordinator.unregister("resource");
      expectResourceNotDisposed(resource);
    });

    it("throws error when unregistering non-existent resource", () => {
      expect(() => coordinator.unregister("nonexistent")).toThrow("Resource 'nonexistent' not registered");
    });

    it("removes resource from group on unregister", () => {
      coordinator.register("resource", createMockResource(), "group1");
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
      coordinator.register("resource1", createMockResource());
      coordinator.register("resource2", createMockResource(), "group1");
      coordinator.register("resource3", createMockResource(), "group1");
      coordinator.register("resource4", createMockResource(), "group2");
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
      expectRegistered(coordinator, "resource1");
      expectNotRegistered(coordinator, "nonexistent");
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
      const resource = createMockResource();
      coordinator.register("resource", resource);
      coordinator.disposeName("resource");
      expectResourceDisposed(resource);
    });

    it("removes resource from registry after disposal", () => {
      coordinator.register("resource", createMockResource());
      coordinator.disposeName("resource");
      expect(coordinator.getRegistered()).not.toContain("resource");
    });

    it("throws error for non-existent resource", () => {
      expect(() => coordinator.disposeName("nonexistent")).toThrow("Resource 'nonexistent' not registered");
    });

    it("logs disposal", () => {
      coordinator.register("resource", createMockResource());
      coordinator.disposeName("resource");
      expect(mockLogger.debug).toHaveBeenCalledWith("Disposed resource: resource");
    });

    it("logs error on disposal failure", () => {
      const error = new Error("Disposal failed");
      coordinator.register("resource", createFailingResource("Disposal failed"));

      expect(() => coordinator.disposeName("resource")).toThrow("Disposal failed");
      expect(mockLogger.error).toHaveBeenCalledWith("Error disposing resource:", error);
    });
  });

  describe("Disposal - All Resources", () => {
    let resource1: DisposableResource;
    let resource2: DisposableResource;
    let resource3: DisposableResource;

    beforeEach(() => {
      resource1 = createMockResource();
      resource2 = createMockResource();
      resource3 = createMockResource();

      coordinator.register("resource1", resource1);
      coordinator.register("resource2", resource2);
      coordinator.register("resource3", resource3);
    });

    it("disposes all resources", () => {
      coordinator.disposeAll();

      expectResourceDisposed(resource1);
      expectResourceDisposed(resource2);
      expectResourceDisposed(resource3);
    });

    it("disposes in LIFO order (reverse registration)", () => {
      const callOrder: string[] = [];

      resource1 = createTrackedResource(callOrder, "resource1");
      resource2 = createTrackedResource(callOrder, "resource2");
      resource3 = createTrackedResource(callOrder, "resource3");

      coordinator.register("resource1", resource1);
      coordinator.register("resource2", resource2);
      coordinator.register("resource3", resource3);

      coordinator.disposeAll();

      expectDisposalOrder(callOrder, ["resource3", "resource2", "resource1"]);
    });

    it("clears all resources from registry", () => {
      coordinator.disposeAll();
      expect(coordinator.getRegistered()).toEqual([]);
    });

    it("clears all groups", () => {
      coordinator.register("grouped", createMockResource(), "group1");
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
      resource2 = createFailingResource("Resource2 failed");
      coordinator.register("resource2", resource2);

      coordinator.disposeAll();

      expectResourceDisposed(resource1);
      expectResourceDisposed(resource3);
      expect(mockLogger.error).toHaveBeenCalledWith("Error disposing resource2:", expect.any(Error));
    });

    it("is idempotent", () => {
      coordinator.disposeAll();
      coordinator.disposeAll();

      expectResourceDisposed(resource1);
      expectResourceDisposed(resource2);
      expectResourceDisposed(resource3);
    });
  });

  describe("Disposal - Group", () => {
    let resource1: DisposableResource;
    let resource2: DisposableResource;
    let resource3: DisposableResource;
    let resource4: DisposableResource;

    beforeEach(() => {
      resource1 = createMockResource();
      resource2 = createMockResource();
      resource3 = createMockResource();
      resource4 = createMockResource();

      coordinator.register("resource1", resource1, "group1");
      coordinator.register("resource2", resource2, "group1");
      coordinator.register("resource3", resource3, "group2");
      coordinator.register("resource4", resource4);
    });

    it("disposes all resources in group", () => {
      coordinator.disposeGroup("group1");

      expectResourceDisposed(resource1);
      expectResourceDisposed(resource2);
      expectResourceNotDisposed(resource3);
      expectResourceNotDisposed(resource4);
    });

    it("removes disposed resources from registry", () => {
      coordinator.disposeGroup("group1");

      expectNotRegistered(coordinator, "resource1", "resource2");
      expectRegistered(coordinator, "resource3", "resource4");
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
      resource1 = createTrackedResource(callOrder, "resource1");
      resource2 = createTrackedResource(callOrder, "resource2");

      coordinator.register("resource1", resource1, "group1");
      coordinator.register("resource2", resource2, "group1");

      coordinator.disposeGroup("group1");

      expectDisposalOrder(callOrder, ["resource2", "resource1"]);
    });

    it("continues on error", () => {
      resource1 = createFailingResource("Resource1 failed");
      coordinator.register("resource1", resource1, "group1");

      coordinator.disposeGroup("group1");

      expectResourceDisposed(resource2);
      expect(mockLogger.error).toHaveBeenCalledWith("Error disposing resource1:", expect.any(Error));
    });
  });

  describe("Coordinator Disposal", () => {
    it("disposes all resources on coordinator disposal", () => {
      const resource1 = createMockResource();
      const resource2 = createMockResource();

      coordinator.register("resource1", resource1);
      coordinator.register("resource2", resource2);

      coordinator.dispose();

      expectResourceDisposed(resource1);
      expectResourceDisposed(resource2);
    });

    it("is idempotent", () => {
      coordinator.register("resource", createMockResource());
      coordinator.dispose();
      coordinator.dispose();

      expect(mockLogger.debug).toHaveBeenCalledTimes(2);
    });

    it("prevents operations after disposal", () => {
      coordinator.dispose();

      expect(() => coordinator.register("test", createMockResource())).toThrow("DisposalCoordinator has been disposed");
      expect(() => coordinator.unregister("test")).toThrow("DisposalCoordinator has been disposed");
      expect(() => coordinator.disposeAll()).toThrow("DisposalCoordinator has been disposed");
      expect(() => coordinator.disposeGroup("test")).toThrow("DisposalCoordinator has been disposed");
      expect(() => coordinator.disposeName("test")).toThrow("DisposalCoordinator has been disposed");
    });

    it("allows queries after disposal", () => {
      coordinator.register("resource", createMockResource());
      coordinator.dispose();

      expect(coordinator.getRegistered()).toEqual([]);
      expectNotRegistered(coordinator, "resource");
      expect(coordinator.getGroups()).toEqual([]);
    });

    it("logs coordinator disposal", () => {
      coordinator.dispose();
      expect(mockLogger.debug).toHaveBeenCalledWith("DisposalCoordinator disposed");
    });
  });

  describe("Edge Cases", () => {
    it("handles resource with failing dispose gracefully", () => {
      coordinator.register("failing", createFailingResource("Intentional failure"));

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
      coordinator.register("resource", createMockResource(), "group1");
      coordinator.disposeName("resource");

      expect(() => coordinator.disposeGroup("group1")).toThrow("Group 'group1' not found");
    });

    it("handles registration with empty string name", () => {
      expect(() => coordinator.register("", createMockResource())).toThrow("Resource name cannot be empty");
    });

    it("handles registration with whitespace-only name", () => {
      expect(() => coordinator.register("   ", createMockResource())).toThrow("Resource name cannot be empty");
    });
  });

  describe("Integration Scenarios", () => {
    it("simulates rendering context disposal", () => {
      const materialPolicy = createMockResource();
      const geometryPool = createMockResource();
      const instancing = createMockResource();
      const infrastructure = createMockResource();
      const visualEffects = createMockResource();
      const selection = createMockResource();
      const cameraControls = createMockResource();

      coordinator.register("materialPolicy", materialPolicy, "services");
      coordinator.register("geometryPool", geometryPool, "services");
      coordinator.register("instancing", instancing, "services");
      coordinator.register("infrastructure", infrastructure, "services");
      coordinator.register("visualEffects", visualEffects, "services");
      coordinator.register("selection", selection, "services");
      coordinator.register("cameraControls", cameraControls, "services");

      coordinator.disposeGroup("services");

      expectResourceDisposed(materialPolicy);
      expectResourceDisposed(geometryPool);
      expectResourceDisposed(instancing);
      expectResourceDisposed(infrastructure);
      expectResourceDisposed(visualEffects);
      expectResourceDisposed(selection);
      expectResourceDisposed(cameraControls);
    });

    it("supports partial cleanup scenarios", () => {
      coordinator.register("service1", createMockResource(), "phase1");
      coordinator.register("service2", createMockResource(), "phase1");
      coordinator.register("service3", createMockResource(), "phase2");

      coordinator.disposeGroup("phase1");

      expectNotRegistered(coordinator, "service1", "service2");
      expectRegistered(coordinator, "service3");

      coordinator.disposeGroup("phase2");
      expectNotRegistered(coordinator, "service3");
    });
  });
});
