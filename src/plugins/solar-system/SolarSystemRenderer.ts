import { GraphicsManager } from "@core/GraphicsManager";
import { World as ECSWorld } from "@core/World";
import { IRenderer } from "@interfaces/IRenderer";
import * as THREE from "three";
import { CelestialBody } from "./components/CelestialBody";
import { Position } from "./components/Position";
import { Rotation } from "./components/Rotation";
import { LightingManager } from "./rendering/LightingManager";
import { MaterialManager } from "./rendering/MaterialManager";

export class SolarSystemRenderer implements IRenderer {
  private created: Set<string> = new Set();
  private enhanced: Set<string> = new Set(); // Track enhanced meshes to avoid re-enhancement
  private lightingInitialized: Set<string> = new Set(); // Track lighting setup to avoid re-initialization
  private warned: Set<string> = new Set(); // avoid spamming logs
  private materialManager: MaterialManager;
  private lightingManager: LightingManager;

  // Astronomical unit scaling constants (preserve from original implementation)
  private static readonly AU_METERS = 1.495978707e11;
  private static readonly AU_SCENE_UNITS = 5; // 1 AU -> 5 scene units
  private static readonly AU_RENDER_SCALE = SolarSystemRenderer.AU_SCENE_UNITS / SolarSystemRenderer.AU_METERS;

  constructor(
    private graphicsManager: GraphicsManager,
    private world: ECSWorld
  ) {
    this.materialManager = new MaterialManager();
    this.lightingManager = new LightingManager();
  }

  update(scene: THREE.Scene, deltaTime: number): void {
    const entities = this.world.getEntities();

    // Process all entities in a single loop (following rigid body pattern more closely)
    for (const entity of entities) {
      const position = entity.getComponent(Position as any) as Position;
      const rotation = entity.getComponent(Rotation as any) as Rotation;
      const celestialBody = entity.getComponent(CelestialBody as any) as CelestialBody;

      if (!position || !rotation || !celestialBody) continue;

      // Convert position from meters to scene units (astronomical scaling)
      const scenePosition = {
        x: position.x * SolarSystemRenderer.AU_RENDER_SCALE,
        y: position.y * SolarSystemRenderer.AU_RENDER_SCALE,
        z: position.z * SolarSystemRenderer.AU_RENDER_SCALE,
      };

      if (!this.created.has(entity.id)) {
        // Create new mesh - all celestial bodies are spheres
        this.graphicsManager.addMesh(entity.id, scenePosition, { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w }, "sphere");

        this.created.add(entity.id);
      } else {
        // Update existing mesh position
        this.graphicsManager.updateMesh(entity.id, scenePosition, { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w });
      }

      // Apply material enhancement once when mesh is created
      if (this.created.has(entity.id) && !this.enhanced.has(entity.id)) {
        this.materialManager.enhanceMesh(entity.id, celestialBody, this.graphicsManager);
        this.enhanced.add(entity.id);
      }

      // Phase 3B Enhancement: Apply dynamic lighting for stellar bodies
      if (this.created.has(entity.id) && celestialBody.bodyType === "star") {
        this.lightingManager.enhanceSceneLighting(entity.id, celestialBody, scenePosition, this.graphicsManager);
        this.lightingInitialized.add(entity.id);
      }
    }

    // Test mode invariant: ensure no dangling mesh IDs
    if (typeof process !== "undefined" && process?.env?.NODE_ENV === "test") {
      const entityIds = new Set(entities.map((e) => e.id));
      for (const id of this.created) {
        if (!entityIds.has(id) && !this.warned.has(id)) {
          this.warned.add(id);
          throw new Error(`SolarSystemRenderer invariant: mesh id ${id} no longer mapped to entity`);
        }
      }
    }
  }

  clear(): void {
    const entities = this.world.getEntities();
    for (const entity of entities) {
      if (this.created.has(entity.id)) {
        this.graphicsManager.removeMesh(entity.id);

        // Remove lighting if it was a stellar body
        const lightId = `${entity.id}-light`;
        if (this.lightingInitialized.has(entity.id) && (this.graphicsManager as any).removeLight) {
          (this.graphicsManager as any).removeLight(lightId);
        }

        this.created.delete(entity.id);
        this.enhanced.delete(entity.id);
        this.lightingInitialized.delete(entity.id);
      }
    }
  }

  dispose(): void {
    this.clear();
    this.materialManager.dispose();
    this.lightingManager.dispose(this.graphicsManager);
  }
}
