import { GraphicsManager } from "@core/GraphicsManager";
import { World as ECSWorld } from "@core/World";
import { IRenderer } from "@interfaces/IRenderer";
import type { RegistryHandle } from "@rendering/ObjectRegistryTypes";
import type { RenderingContext } from "@rendering/RenderingContext";
import { Mesh, PointLight, Scene, SphereGeometry } from "@rendering/three";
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
  private handles: Map<string, RegistryHandle> = new Map(); // Phase 4.5: registry handles
  private lightHandles: Map<string, RegistryHandle> = new Map(); // Phase 4.5: light registry handles
  private materialManager: MaterialManager;
  private lightingManager: LightingManager;

  // Phase 4.5: Support both RenderingContext (service) and GraphicsManager (legacy)
  private readonly _renderingContext: RenderingContext | undefined;
  private readonly _graphicsManager: GraphicsManager | undefined;

  // Astronomical unit scaling constants (preserve from original implementation)
  private static readonly AU_METERS = 1.495978707e11;
  private static readonly AU_SCENE_UNITS = 5; // 1 AU -> 5 scene units
  private static readonly AU_RENDER_SCALE = SolarSystemRenderer.AU_SCENE_UNITS / SolarSystemRenderer.AU_METERS;

  constructor(
    renderingContextOrGraphicsManager: RenderingContext | GraphicsManager,
    private world: ECSWorld
  ) {
    // Detect which dependency was passed
    if ("registry" in renderingContextOrGraphicsManager) {
      // It's a RenderingContext (has registry property)
      this._renderingContext = renderingContextOrGraphicsManager as RenderingContext;
    } else {
      // It's GraphicsManager (legacy)
      this._graphicsManager = renderingContextOrGraphicsManager as GraphicsManager;
    }

    this.materialManager = new MaterialManager();
    this.lightingManager = new LightingManager();
  }

  update(scene: Scene, deltaTime: number): void {
    // Phase 4.5: Delegate to appropriate implementation
    if (this._renderingContext) {
      this._updateServiceMode(scene, deltaTime);
    } else if (this._graphicsManager) {
      this._updateLegacyMode(scene, deltaTime);
    }
  }

  /**
   * Service mode: Use RenderingContext (registry)
   */
  private _updateServiceMode(scene: Scene, deltaTime: number): void {
    if (!this._renderingContext) return;

    const entities = this.world.getEntities();
    const { registry } = this._renderingContext;

    // Process all entities in a single loop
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
        const geom = new SphereGeometry(1, 32, 32);
        const mesh = new Mesh(geom);
        mesh.position.set(scenePosition.x, scenePosition.y, scenePosition.z);
        mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);

        // Register and add to scene
        const handle = registry.create({ id: entity.id, object: mesh });
        this.handles.set(entity.id, handle);
        scene.add(mesh);
        this.created.add(entity.id);

        // Material enhancement
        const config = this.materialManager.getMaterialConfigFor(celestialBody.name, celestialBody);
        mesh.userData.enhanced = true;
        mesh.userData.bodyType = celestialBody.bodyType;
        mesh.userData.materialConfig = config;

        // Apply material if present
        if (mesh.material && config) {
          const mat = mesh.material as any;
          if (mat.color) mat.color.setHex(config.color);
          if (config.emissive && mat.emissive) {
            mat.emissive.setHex(config.emissive);
            mat.emissiveIntensity = config.emissiveIntensity || 1.0;
          }
        }
        this.enhanced.add(entity.id);

        // Dynamic lighting for stars
        if (celestialBody.bodyType === "star") {
          const lightId = `${entity.id}-light`;
          // Use a default intensity since luminosity property doesn't exist
          const light = new PointLight(0xffffff, 1.0, 100);
          light.position.set(scenePosition.x, scenePosition.y, scenePosition.z);

          const lightHandle = registry.create({ id: lightId, object: light });
          this.lightHandles.set(lightId, lightHandle);
          scene.add(light);
          this.lightingInitialized.add(entity.id);
        }
      } else {
        // Update existing mesh position
        const obj = registry.get(entity.id);
        if (obj && "position" in obj) {
          (obj as any).position.set(scenePosition.x, scenePosition.y, scenePosition.z);
          (obj as any).quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
        }

        // Update light position for stars
        if (celestialBody.bodyType === "star" && this.lightingInitialized.has(entity.id)) {
          const lightId = `${entity.id}-light`;
          const light = registry.get(lightId);
          if (light && "position" in light) {
            (light as any).position.set(scenePosition.x, scenePosition.y, scenePosition.z);
          }
        }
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

  /**
   * Legacy mode: Use GraphicsManager (backward compatibility)
   */
  private _updateLegacyMode(scene: Scene, deltaTime: number): void {
    if (!this._graphicsManager) return;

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
        this._graphicsManager.addMesh(entity.id, scenePosition, { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w }, "sphere");

        this.created.add(entity.id);
      } else {
        // Update existing mesh position
        this._graphicsManager.updateMesh(entity.id, scenePosition, { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w });
      }

      // Apply material enhancement once when mesh is created
      if (this.created.has(entity.id) && !this.enhanced.has(entity.id)) {
        this.materialManager.enhanceMesh(entity.id, celestialBody, this._graphicsManager);
        this.enhanced.add(entity.id);
      }

      // Phase 3B Enhancement: Apply dynamic lighting for stellar bodies
      if (this.created.has(entity.id) && celestialBody.bodyType === "star") {
        this.lightingManager.enhanceSceneLighting(entity.id, celestialBody, scenePosition, this._graphicsManager);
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
    // Phase 4.5: Service mode - dispose handles
    if (this._renderingContext) {
      for (const handle of this.handles.values()) {
        handle.dispose();
      }
      this.handles.clear();

      for (const lightHandle of this.lightHandles.values()) {
        lightHandle.dispose();
      }
      this.lightHandles.clear();
    } else if (this._graphicsManager) {
      // Legacy mode - manual scene removal
      const entities = this.world.getEntities();
      for (const entity of entities) {
        if (this.created.has(entity.id)) {
          this._graphicsManager.removeMesh(entity.id);

          // Remove lighting if it was a stellar body
          const lightId = `${entity.id}-light`;
          if (this.lightingInitialized.has(entity.id) && (this._graphicsManager as any).removeLight) {
            (this._graphicsManager as any).removeLight(lightId);
          }
        }
      }
    }

    this.created.clear();
    this.enhanced.clear();
    this.lightingInitialized.clear();
  }

  dispose(): void {
    this.clear();
    this.materialManager.dispose();

    // Phase 4.5: LightingManager.dispose() only for legacy mode
    if (this._graphicsManager) {
      this.lightingManager.dispose(this._graphicsManager);
    }
  }
}
