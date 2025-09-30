/**
 * Tests for core boundary interfaces
 * Validates interface contracts and relationships
 */

import { IControlPanelProvider, IParameterGroupDescriptor } from "@interfaces/IControlPanelProvider";
import { IGenericCreationParams } from "@interfaces/IGenericCreationParams";
import { IMeshFactory } from "@interfaces/IMeshFactory";
import { IRenderingHost } from "@interfaces/IRenderingHost";
import { IRuntimeLoop } from "@interfaces/IRuntimeLoop";

describe("Core Boundary Interfaces", () => {
  describe("IRuntimeLoop", () => {
    it("should define runtime loop contract", () => {
      // Test interface shape by creating a mock implementation
      const mockRuntimeLoop: IRuntimeLoop = {
        preTick: jest.fn(),
        step: jest.fn(),
        postTick: jest.fn(),
        isActive: true,
        id: "test-runtime",
      };

      // Verify all required methods exist
      expect(typeof mockRuntimeLoop.preTick).toBe("function");
      expect(typeof mockRuntimeLoop.step).toBe("function");
      expect(typeof mockRuntimeLoop.postTick).toBe("function");
      expect(typeof mockRuntimeLoop.isActive).toBe("boolean");
      expect(typeof mockRuntimeLoop.id).toBe("string");
    });

    it("should support runtime loop lifecycle", () => {
      const mockRuntimeLoop: IRuntimeLoop = {
        preTick: jest.fn(),
        step: jest.fn(),
        postTick: jest.fn(),
        isActive: true,
        id: "lifecycle-test",
      };

      const dt = 0.016; // 16ms frame time

      // Simulate frame update cycle
      mockRuntimeLoop.preTick(dt);
      mockRuntimeLoop.step(dt);
      mockRuntimeLoop.postTick(dt);

      expect(mockRuntimeLoop.preTick).toHaveBeenCalledWith(dt);
      expect(mockRuntimeLoop.step).toHaveBeenCalledWith(dt);
      expect(mockRuntimeLoop.postTick).toHaveBeenCalledWith(dt);
    });
  });

  describe("IControlPanelProvider", () => {
    it("should define control panel provider contract", () => {
      const mockProvider: IControlPanelProvider = {
        getParameterGroups: jest.fn().mockReturnValue([]),
        getCurrentParameters: jest.fn().mockReturnValue({}),
        updateParameter: jest.fn(),
        providerId: "test-provider",
      };

      expect(typeof mockProvider.getParameterGroups).toBe("function");
      expect(typeof mockProvider.getCurrentParameters).toBe("function");
      expect(typeof mockProvider.updateParameter).toBe("function");
      expect(typeof mockProvider.providerId).toBe("string");
    });

    it("should support parameter group descriptors", () => {
      const testGroup: IParameterGroupDescriptor = {
        id: "physics-group",
        title: "Physics Parameters",
        schema: [
          {
            id: "mass",
            label: "Mass",
            type: "number",
            defaultValue: 1.0,
            min: 0.1,
            max: 10.0,
            step: 0.1,
          },
        ],
        actions: [
          {
            id: "spawn",
            label: "Spawn Object",
            handler: jest.fn(),
            enabled: true,
          },
        ],
      };

      expect(testGroup.id).toBe("physics-group");
      expect(testGroup.schema).toHaveLength(1);
      expect(testGroup.actions).toHaveLength(1);
      expect(testGroup.schema[0].type).toBe("number");
    });
  });

  describe("IMeshFactory", () => {
    it("should define mesh factory contract", () => {
      const mockFactory: IMeshFactory = {
        createMesh: jest.fn().mockReturnValue(null),
        getSupportedKinds: jest.fn().mockReturnValue(["cube", "sphere"]),
        updateMesh: jest.fn().mockReturnValue(true),
        disposeMesh: jest.fn(),
        factoryId: "test-factory",
      };

      expect(typeof mockFactory.createMesh).toBe("function");
      expect(typeof mockFactory.getSupportedKinds).toBe("function");
      expect(typeof mockFactory.updateMesh).toBe("function");
      expect(typeof mockFactory.disposeMesh).toBe("function");
      expect(typeof mockFactory.factoryId).toBe("string");
    });

    it("should support kind-based mesh creation", () => {
      const mockFactory: IMeshFactory = {
        createMesh: jest.fn().mockReturnValue({}),
        getSupportedKinds: jest.fn().mockReturnValue(["cube"]),
        updateMesh: jest.fn().mockReturnValue(true),
        disposeMesh: jest.fn(),
        factoryId: "kind-factory",
      };

      const params = { size: 1.0, material: "basic" };
      const result = mockFactory.createMesh("cube", params);

      expect(mockFactory.createMesh).toHaveBeenCalledWith("cube", params);
      expect(result).toBeDefined();
    });
  });

  describe("IRenderingHost", () => {
    it("should define rendering host contract", () => {
      const mockHost: IRenderingHost = {
        getScene: jest.fn().mockReturnValue({}),
        getCamera: jest.fn().mockReturnValue({}),
        addObject: jest.fn(),
        removeObject: jest.fn(),
        getObject: jest.fn().mockReturnValue(null),
        setTransform: jest.fn(),
        ensureInfrastructure: jest.fn(),
        clearObjects: jest.fn(),
        getObjectIds: jest.fn().mockReturnValue([]),
        render: jest.fn(),
        addMesh: jest.fn(),
        updateMesh: jest.fn(),
        removeMesh: jest.fn(),
      };

      expect(typeof mockHost.getScene).toBe("function");
      expect(typeof mockHost.getCamera).toBe("function");
      expect(typeof mockHost.addObject).toBe("function");
      expect(typeof mockHost.removeObject).toBe("function");
      expect(typeof mockHost.getObject).toBe("function");
      expect(typeof mockHost.setTransform).toBe("function");
      expect(typeof mockHost.ensureInfrastructure).toBe("function");
      expect(typeof mockHost.clearObjects).toBe("function");
      expect(typeof mockHost.getObjectIds).toBe("function");
      expect(typeof mockHost.render).toBe("function");
    });
  });

  describe("IGenericCreationParams", () => {
    it("should define generic creation parameters", () => {
      const params: IGenericCreationParams = {
        kind: "cube",
        position: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        pluginParameters: {
          mass: 1.0,
          friction: 0.5,
          restitution: 0.3,
        },
        name: "Test Cube",
        metadata: {
          createdBy: "test",
          timestamp: Date.now(),
        },
      };

      expect(params.kind).toBe("cube");
      expect(params.position).toEqual({ x: 0, y: 1, z: 0 });
      expect(params.pluginParameters.mass).toBe(1.0);
      expect(params.name).toBe("Test Cube");
      expect(params.metadata).toBeDefined();
    });

    it("should support kind instead of shape", () => {
      const cubeParams: IGenericCreationParams = {
        kind: "cube",
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        pluginParameters: {},
      };

      const sphereParams: IGenericCreationParams = {
        kind: "sphere",
        position: { x: 1, y: 1, z: 1 },
        rotation: { x: 0, y: 0, z: 0 },
        pluginParameters: {},
      };

      const customParams: IGenericCreationParams = {
        kind: "custom-entity",
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        pluginParameters: { customProperty: "value" },
      };

      expect(cubeParams.kind).toBe("cube");
      expect(sphereParams.kind).toBe("sphere");
      expect(customParams.kind).toBe("custom-entity");
      expect(customParams.pluginParameters.customProperty).toBe("value");
    });
  });

  describe("Interface Integration", () => {
    it("should support composition patterns", () => {
      // Test that interfaces can work together
      const mockRuntimeLoop: IRuntimeLoop = {
        preTick: jest.fn(),
        step: jest.fn(),
        postTick: jest.fn(),
        isActive: true,
        id: "integration-runtime",
      };

      const mockControlProvider: IControlPanelProvider = {
        getParameterGroups: jest.fn().mockReturnValue([
          {
            id: "settings",
            title: "Settings",
            schema: [],
            actions: [],
          },
        ]),
        getCurrentParameters: jest.fn().mockReturnValue({}),
        updateParameter: jest.fn(),
        providerId: "integration-provider",
      };

      const mockMeshFactory: IMeshFactory = {
        createMesh: jest.fn(),
        getSupportedKinds: jest.fn().mockReturnValue(["cube"]),
        updateMesh: jest.fn(),
        disposeMesh: jest.fn(),
        factoryId: "integration-factory",
      };

      // Verify they can be used together
      expect(mockRuntimeLoop.isActive).toBe(true);
      expect(mockControlProvider.getParameterGroups()).toHaveLength(1);
      expect(mockMeshFactory.getSupportedKinds()).toContain("cube");
    });
  });
});
