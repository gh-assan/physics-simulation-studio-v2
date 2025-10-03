import { World as ECSWorld } from "@core/World";
import { ISceneBuilder, SceneBuildParams, SceneBuildResult, SceneType } from "@interfaces/ISceneBuilder";
import { SolarSystemEntityCreationService } from "./services/SolarSystemEntityCreationService";

// ECS-based interface for scene building context
interface SolarSystemSceneBuilderContext {
  world?: ECSWorld;
  entityCreationService?: SolarSystemEntityCreationService;
}

// Global context (will be set by plugin during registration)
let _context: SolarSystemSceneBuilderContext | null = null;

export function __setSolarSystemSceneBuilderContext(ctx: SolarSystemSceneBuilderContext) {
  _context = ctx;
}

export class SolarSystemSceneBuilder implements ISceneBuilder {
  canBuildScene(scene: SceneType | string): boolean {
    return scene === "solar-system-default" || scene === "solar-system";
  }

  async buildScene(scene: SceneType | string, params: SceneBuildParams): Promise<SceneBuildResult> {
    if (!this.canBuildScene(scene)) {
      return { success: false, entityCount: 0, message: "Unsupported scene" };
    }

    if (!_context?.world || !_context?.entityCreationService) {
      return {
        success: false,
        entityCount: 0,
        error: "Solar system scene builder context not set",
      };
    }

    try {
      // Create a basic solar system using the ECS entity creation service
      const entities = _context.entityCreationService.createBasicSolarSystem();

      // Add entities to the world
      entities.forEach((entity) => _context!.world!.addEntity(entity));

      return {
        success: true,
        entityCount: entities.length,
        message: `Solar system created with ${entities.length} celestial bodies`,
      };
    } catch (error) {
      return {
        success: false,
        entityCount: 0,
        error: `Failed to build solar system scene: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }
}
