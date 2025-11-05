import { Entity } from "@core/Entity";
import { BaseRenderer } from "@core/plugin-helpers/renderers";
import { World as ECSWorld } from "@core/World";
import type { RegistryHandle } from "@rendering/ObjectRegistryTypes";
import type { RenderingContext } from "@rendering/RenderingContext";
import { Mesh, PointLight, Scene } from "@rendering/three";
import { CelestialBody } from "./components/CelestialBody";
import { Position } from "./components/Position";
import { Rotation } from "./components/Rotation";
import { MaterialManager } from "./rendering/MaterialManager";

const SPHERE_SEGMENTS = 32;
const STAR_LIGHT_COLOR = 0xffffff;
const STAR_LIGHT_INTENSITY = 1.0;
const STAR_LIGHT_DISTANCE = 100;

export class SolarSystemRenderer extends BaseRenderer {
  private lightingInitialized = new Set<string>();
  private lightHandles = new Map<string, RegistryHandle>();
  private materialManager: MaterialManager;

  private static readonly AU_METERS = 1.495978707e11;
  private static readonly AU_SCENE_UNITS = 5;
  private static readonly AU_RENDER_SCALE = SolarSystemRenderer.AU_SCENE_UNITS / SolarSystemRenderer.AU_METERS;

  constructor(renderingContext: RenderingContext, world: ECSWorld) {
    super(renderingContext, world);
    this.materialManager = new MaterialManager();
  }

  protected shouldRenderEntity(entity: Entity): boolean {
    return entity.hasComponent(Position as any) && entity.hasComponent(Rotation as any) && entity.hasComponent(CelestialBody as any);
  }

  protected createMeshForEntity(entity: Entity): Mesh {
    const position = entity.getComponent(Position as any) as Position;
    const rotation = entity.getComponent(Rotation as any) as Rotation;
    const celestialBody = entity.getComponent(CelestialBody as any) as CelestialBody;

    // Convert position from meters to scene units
    const scenePosition = this.toScenePosition(position);

    // Create sphere geometry
    const geom = this.ctx.geometry.acquire("sphere", { radius: 1, widthSegments: SPHERE_SEGMENTS, heightSegments: SPHERE_SEGMENTS });

    // Create material
    const material = this.ctx.materials.create({ kind: "lambert" }, { entityId: entity.id, policyName: "default" });

    const mesh = new Mesh(geom, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.set(scenePosition.x, scenePosition.y, scenePosition.z);
    mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);

    // Material enhancement
    const config = this.materialManager.getMaterialConfigFor(celestialBody.name, celestialBody);
    mesh.userData.bodyType = celestialBody.bodyType;
    mesh.userData.materialConfig = config;

    // Apply material config
    if (config) {
      const mat = mesh.material as any;
      if (mat.color) mat.color.setHex(config.color);
      if (config.emissive && mat.emissive) {
        mat.emissive.setHex(config.emissive);
        mat.emissiveIntensity = config.emissiveIntensity || 1.0;
      }
    }

    // Dynamic lighting for stars
    if (celestialBody.bodyType === "star") {
      this.createStarLight(entity.id, scenePosition);
    }

    return mesh;
  }

  protected updateMesh(entity: Entity, mesh: Mesh): void {
    const position = entity.getComponent(Position as any) as Position;
    const rotation = entity.getComponent(Rotation as any) as Rotation;
    const celestialBody = entity.getComponent(CelestialBody as any) as CelestialBody;

    // Update position with astronomical scaling
    const scenePosition = this.toScenePosition(position);
    mesh.position.set(scenePosition.x, scenePosition.y, scenePosition.z);
    mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);

    // Update light position for stars
    if (celestialBody.bodyType === "star" && this.lightingInitialized.has(entity.id)) {
      const lightId = `${entity.id}-light`;
      const light = this.ctx.registry.get(lightId);
      if (light && "position" in light) {
        (light as any).position.set(scenePosition.x, scenePosition.y, scenePosition.z);
      }
    }
  }

  private toScenePosition(position: Position): { x: number; y: number; z: number } {
    return {
      x: position.x * SolarSystemRenderer.AU_RENDER_SCALE,
      y: position.y * SolarSystemRenderer.AU_RENDER_SCALE,
      z: position.z * SolarSystemRenderer.AU_RENDER_SCALE,
    };
  }

  private createStarLight(entityId: string, scenePosition: { x: number; y: number; z: number }): void {
    const lightId = `${entityId}-light`;
    const light = new PointLight(STAR_LIGHT_COLOR, STAR_LIGHT_INTENSITY, STAR_LIGHT_DISTANCE);
    light.position.set(scenePosition.x, scenePosition.y, scenePosition.z);

    const lightHandle = this.ctx.registry.create({ id: lightId, object: light });
    this.lightHandles.set(lightId, lightHandle);
    this.lightingInitialized.add(entityId);

    const scene = this.ctx.registry.get("__scene") as Scene | undefined;
    if (scene) scene.add(light);
  }

  clear(): void {
    super.clear();

    for (const lightHandle of this.lightHandles.values()) {
      lightHandle.dispose();
    }
    this.lightHandles.clear();
    this.lightingInitialized.clear();
  }

  dispose(): void {
    this.clear();
    this.materialManager.dispose();
  }
}
