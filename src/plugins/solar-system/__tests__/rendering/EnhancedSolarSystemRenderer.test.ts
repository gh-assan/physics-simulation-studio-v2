/**
 * Enhanced SolarSystemRenderer Test Suite
 * Basic tests for Phase 3A renderer enhancements with material management
 */

import { Entity } from "@core/Entity";
import { World as ECSWorld } from "@core/World";
import * as THREE from "three";
import { CelestialBody } from "../../components/CelestialBody";
import { Position } from "../../components/Position";
import { Rotation } from "../../components/Rotation";
import { SolarSystemRenderer } from "../../SolarSystemRenderer";

// Create mock RenderingContext
function createMockRenderingContext() {
  const mockHandles = new Map();
  return {
    registry: {
      create: jest.fn((opts: any) => {
        const handle = { dispose: jest.fn(), object: opts.object };
        mockHandles.set(opts.id, handle);
        return handle;
      }),
      get: jest.fn((id: string) => mockHandles.get(id)?.object),
    },
    geometry: {
      acquire: jest.fn(() => new THREE.SphereGeometry(1, 32, 32)),
    },
    materials: {
      create: jest.fn(() => new THREE.MeshLambertMaterial()),
    },
    _mockHandles: mockHandles,
  };
}

describe("Enhanced SolarSystemRenderer", () => {
  let renderer: SolarSystemRenderer;
  let world: ECSWorld;
  let mockRenderingContext: any;
  let mockScene: THREE.Scene;

  beforeEach(() => {
    world = new ECSWorld();
    mockRenderingContext = createMockRenderingContext();
    mockScene = new THREE.Scene();

    renderer = new SolarSystemRenderer(mockRenderingContext, world);
  });

  afterEach(() => {
    renderer.dispose();
  });

  describe("Basic Functionality", () => {
    it("should create and enhance meshes for celestial bodies", () => {
      // Create test entity with celestial body
      const entity = new Entity();
      const celestialBody = new CelestialBody("sun", 1.989e30, 6.96e8, "star");
      const position = new Position(0, 0, 0);
      const rotation = new Rotation(0, 0, 0, 1);

      entity.addComponent(celestialBody);
      entity.addComponent(position);
      entity.addComponent(rotation);
      world.addEntity(entity);

      renderer.update(mockScene, 16);

      // Should create mesh via registry
      expect(mockRenderingContext.registry.create).toHaveBeenCalledWith(expect.objectContaining({ id: entity.id }));

      // Should create material using RenderingContext
      expect(mockRenderingContext.materials.create).toHaveBeenCalled();

      // Check that mesh has been registered
      const handle = mockRenderingContext._mockHandles.get(entity.id);
      expect(handle).toBeDefined();
      const mesh = handle.object;

      // Check that mesh has been enhanced (should have userData properties)
      expect(mesh.userData.enhanced).toBe(true);
      expect(mesh.userData.bodyType).toBe("star");
    });

    it("should handle missing meshes gracefully", () => {
      const entity = new Entity();
      const celestialBody = new CelestialBody("earth", 5.972e24, 6.371e6, "planet");
      const position = new Position(0, 0, 0);
      const rotation = new Rotation(0, 0, 0, 1);

      entity.addComponent(celestialBody);
      entity.addComponent(position);
      entity.addComponent(rotation);
      world.addEntity(entity);

      // Mock registry.get to return null (simulating missing mesh)
      mockRenderingContext.registry.get.mockReturnValue(null);

      // Should not throw when mesh enhancement fails
      expect(() => {
        renderer.update(mockScene, 16);
      }).not.toThrow();
    });

    it("should dispose without errors", () => {
      // Should not throw during disposal
      expect(() => {
        renderer.dispose();
      }).not.toThrow();
    });
  });
});
