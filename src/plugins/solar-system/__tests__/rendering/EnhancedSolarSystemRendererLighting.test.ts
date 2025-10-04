/**
 * Enhanced SolarSystemRenderer Test Suite with Dynamic Lighting
 * Tests for Phase 3B lighting integration
 */

import { Entity } from "@core/Entity";
import { World as ECSWorld } from "@core/World";
import { CelestialBody } from "../../components/CelestialBody";
import { Position } from "../../components/Position";
import { Rotation } from "../../components/Rotation";
import { SolarSystemRenderer } from "../../SolarSystemRenderer";

// Mock GraphicsManager with lighting support
class MockGraphicsManager {
  private meshes: Map<string, any> = new Map();
  public addLight = jest.fn();
  public updateLight = jest.fn();
  public removeLight = jest.fn();

  addMesh(id: string, position: any, rotation: any, geometryType: string) {
    const mockMesh = {
      position: { set: jest.fn() },
      rotation: { set: jest.fn() },
      material: {
        color: { setHex: jest.fn() },
        emissive: { setHex: jest.fn() },
        needsUpdate: false,
      },
      userData: {} as any,
    };
    this.meshes.set(id, mockMesh);
  }

  updateMesh(id: string, position: any, rotation: any) {
    const mesh = this.meshes.get(id);
    if (mesh) {
      mesh.position.set(position.x, position.y, position.z);
    }
  }

  removeMesh(id: string) {
    this.meshes.delete(id);
  }

  getMesh(id: string) {
    return this.meshes.get(id);
  }
}

describe("Enhanced SolarSystemRenderer with Dynamic Lighting", () => {
  let renderer: SolarSystemRenderer;
  let world: ECSWorld;
  let mockGraphicsManager: MockGraphicsManager;
  let mockScene: any;

  beforeEach(() => {
    world = new ECSWorld();
    mockGraphicsManager = new MockGraphicsManager();
    mockScene = {};
    renderer = new SolarSystemRenderer(mockGraphicsManager as any, world);
  });

  afterEach(() => {
    renderer.dispose();
  });

  describe("Stellar Lighting", () => {
    it("should add directional lighting for stellar bodies", () => {
      // Create a sun entity
      const sun = new Entity();
      sun.addComponent(new CelestialBody("sun", 1.989e30, 6.96e8, "star"));
      sun.addComponent(new Position(0, 0, 0));
      sun.addComponent(new Rotation(0, 0, 0, 1));
      world.addEntity(sun);

      // Update renderer
      renderer.update(mockScene, 0.016);

      // Verify that lighting was added for the sun (using entity ID since that's how it works)
      expect(mockGraphicsManager.addLight).toHaveBeenCalledWith(
        `${sun.id}-light`,
        expect.objectContaining({
          type: "directional",
          position: { x: 0, y: 0, z: 0 },
          target: { x: 0, y: 0, z: 0 },
          color: 0xffffff,
          intensity: expect.any(Number),
          castShadow: true,
        })
      );
    });

    it("should not add lighting for non-stellar bodies", () => {
      // Create an earth entity
      const earth = new Entity();
      earth.addComponent(new CelestialBody("earth", 5.972e24, 6.371e6, "planet"));
      earth.addComponent(new Position(1.496e11, 0, 0)); // 1 AU from sun
      earth.addComponent(new Rotation(0, 0, 0, 1));
      world.addEntity(earth);

      // Update renderer
      renderer.update(mockScene, 0.016);

      // Verify that no lighting was added for the planet
      expect(mockGraphicsManager.addLight).not.toHaveBeenCalled();
    });

    it("should update light positions when stellar bodies move", () => {
      // Create a sun entity
      const sun = new Entity();
      sun.addComponent(new CelestialBody("sun", 1.989e30, 6.96e8, "star"));
      sun.addComponent(new Position(0, 0, 0));
      sun.addComponent(new Rotation(0, 0, 0, 1));
      world.addEntity(sun);

      // First update
      renderer.update(mockScene, 0.016);
      expect(mockGraphicsManager.addLight).toHaveBeenCalledTimes(1);

      // Move the sun and update again
      const position = sun.getComponent(Position as any) as Position;
      position.x = 1000;
      position.y = 500;
      renderer.update(mockScene, 0.016);

      // Verify that light position was updated
      expect(mockGraphicsManager.updateLight).toHaveBeenCalledWith(
        `${sun.id}-light`,
        expect.objectContaining({
          position: expect.objectContaining({
            x: expect.any(Number),
            y: expect.any(Number),
            z: expect.any(Number),
          }),
        })
      );
    });
  });

  describe("Multiple Light Sources", () => {
    it("should handle multiple stellar bodies with separate lighting", () => {
      // Create sun and another star
      const sun = new Entity();
      sun.addComponent(new CelestialBody("sun", 1.989e30, 6.96e8, "star"));
      sun.addComponent(new Position(0, 0, 0));
      sun.addComponent(new Rotation(0, 0, 0, 1));
      world.addEntity(sun);

      const proxima = new Entity();
      proxima.addComponent(new CelestialBody("proxima-centauri", 2.446e29, 1.002e8, "star"));
      proxima.addComponent(new Position(4.0e16, 0, 0)); // ~4.2 light years away
      proxima.addComponent(new Rotation(0, 0, 0, 1));
      world.addEntity(proxima);

      // Update renderer
      renderer.update(mockScene, 0.016);

      // Verify that both lights were added
      expect(mockGraphicsManager.addLight).toHaveBeenCalledTimes(2);
      expect(mockGraphicsManager.addLight).toHaveBeenCalledWith(`${sun.id}-light`, expect.any(Object));
      expect(mockGraphicsManager.addLight).toHaveBeenCalledWith(`${proxima.id}-light`, expect.any(Object));
    });
  });

  describe("Lighting Cleanup", () => {
    it("should remove lights when stellar bodies are removed", () => {
      // Create a sun entity
      const sun = new Entity();
      sun.addComponent(new CelestialBody("sun", 1.989e30, 6.96e8, "star"));
      sun.addComponent(new Position(0, 0, 0));
      sun.addComponent(new Rotation(0, 0, 0, 1));
      world.addEntity(sun);

      // Update renderer to create light
      renderer.update(mockScene, 0.016);
      expect(mockGraphicsManager.addLight).toHaveBeenCalledWith(`${sun.id}-light`, expect.any(Object));

      // Clear renderer
      renderer.clear();

      // Verify that light was removed
      expect(mockGraphicsManager.removeLight).toHaveBeenCalledWith(`${sun.id}-light`);
    });
  });
});
