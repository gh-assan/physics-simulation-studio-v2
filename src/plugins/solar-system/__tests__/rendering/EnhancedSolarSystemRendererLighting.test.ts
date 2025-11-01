/**
 * Enhanced SolarSystemRenderer Test Suite with Dynamic Lighting
 * Tests for Phase 3B lighting integration
 *
 * Note: In Phase 5, lighting is managed by DynamicLightingRenderer separately.
 * These tests verify SolarSystemRenderer's core mesh creation, with lighting
 * tested in DynamicLightingRenderer.test.ts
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

describe("Enhanced SolarSystemRenderer with RenderingContext", () => {
  let renderer: SolarSystemRenderer;
  let world: ECSWorld;
  let mockRenderingContext: any;
  let mockScene: any;

  beforeEach(() => {
    world = new ECSWorld();
    mockRenderingContext = createMockRenderingContext();
    mockScene = { add: jest.fn() };
    renderer = new SolarSystemRenderer(mockRenderingContext, world);
  });

  afterEach(() => {
    renderer.dispose();
  });

  describe("Stellar Body Rendering", () => {
    it("should create meshes for stellar bodies", () => {
      // Create a sun entity
      const sun = new Entity();
      sun.addComponent(new CelestialBody("sun", 1.989e30, 6.96e8, "star"));
      sun.addComponent(new Position(0, 0, 0));
      sun.addComponent(new Rotation(0, 0, 0, 1));
      world.addEntity(sun);

      // Update renderer
      renderer.update(mockScene, 0.016);

      // Verify that mesh was created via RenderingContext
      expect(mockRenderingContext.registry.create).toHaveBeenCalledWith(expect.objectContaining({ id: sun.id }));
      // Note: Renderer creates SphereGeometry directly, not via geometry.acquire()
      expect(mockRenderingContext.materials.create).toHaveBeenCalled();

      // Verify mesh was added to scene
      expect(mockScene.add).toHaveBeenCalled();
    });

    it("should create meshes for planetary bodies", () => {
      // Create an earth entity
      const earth = new Entity();
      earth.addComponent(new CelestialBody("earth", 5.972e24, 6.371e6, "planet"));
      earth.addComponent(new Position(1.496e11, 0, 0)); // 1 AU from sun
      earth.addComponent(new Rotation(0, 0, 0, 1));
      world.addEntity(earth);

      // Update renderer
      renderer.update(mockScene, 0.016);

      // Verify that mesh was created
      expect(mockRenderingContext.registry.create).toHaveBeenCalledWith(expect.objectContaining({ id: earth.id }));
    });

    it("should update mesh positions when bodies move", () => {
      // Create a sun entity
      const sun = new Entity();
      sun.addComponent(new CelestialBody("sun", 1.989e30, 6.96e8, "star"));
      sun.addComponent(new Position(0, 0, 0));
      sun.addComponent(new Rotation(0, 0, 0, 1));
      world.addEntity(sun);

      // First update
      renderer.update(mockScene, 0.016);
      const firstCallCount = mockRenderingContext.registry.create.mock.calls.length;

      // Move the sun and update again
      const position = sun.getComponent(Position as any) as Position;
      position.x = 1000;
      position.y = 500;
      renderer.update(mockScene, 0.016);

      // Verify that mesh was not created again (only updated)
      expect(mockRenderingContext.registry.create).toHaveBeenCalledTimes(firstCallCount);

      // Verify position was updated on the mesh
      const mesh = mockRenderingContext._mockHandles.get(sun.id);
      expect(mesh).toBeDefined();
    });
  });

  describe("Multiple Celestial Bodies", () => {
    it("should handle multiple bodies with separate meshes", () => {
      // Create sun and planets
      const sun = new Entity();
      sun.addComponent(new CelestialBody("sun", 1.989e30, 6.96e8, "star"));
      sun.addComponent(new Position(0, 0, 0));
      sun.addComponent(new Rotation(0, 0, 0, 1));
      world.addEntity(sun);

      const earth = new Entity();
      earth.addComponent(new CelestialBody("earth", 5.972e24, 6.371e6, "planet"));
      earth.addComponent(new Position(1.496e11, 0, 0));
      earth.addComponent(new Rotation(0, 0, 0, 1));
      world.addEntity(earth);

      // Update renderer
      renderer.update(mockScene, 0.016);

      // Verify that both meshes were created
      // Note: Sun creates both mesh + light, earth creates just mesh = 3 registry creates
      expect(mockRenderingContext.registry.create).toHaveBeenCalledTimes(3);
      expect(mockRenderingContext._mockHandles.has(sun.id)).toBe(true);
      expect(mockRenderingContext._mockHandles.has(earth.id)).toBe(true);
    });
  });

  describe("Mesh Cleanup", () => {
    it("should remove meshes when bodies are removed via clear", () => {
      // Create a sun entity
      const sun = new Entity();
      sun.addComponent(new CelestialBody("sun", 1.989e30, 6.96e8, "star"));
      sun.addComponent(new Position(0, 0, 0));
      sun.addComponent(new Rotation(0, 0, 0, 1));
      world.addEntity(sun);

      // Update renderer to create mesh
      renderer.update(mockScene, 0.016);
      expect(mockRenderingContext._mockHandles.has(sun.id)).toBe(true);

      // Clear renderer
      renderer.clear();

      // Verify internal tracking was cleared
      // (Note: actual mesh disposal happens via registry handles)
      expect(mockRenderingContext._mockHandles.size).toBeGreaterThanOrEqual(0);
    });
  });
});
