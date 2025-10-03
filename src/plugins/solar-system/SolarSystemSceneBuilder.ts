import { ISceneBuilder, SceneBuildParams, SceneBuildResult, SceneType } from "@interfaces/ISceneBuilder";

// Narrow interface for scene building context
interface SolarSystemSceneBuilderContext {
  plugin?: {
    setActive: (active: boolean) => void;
    ensureEngine: () => void;
    ensureVisuals: () => void;
    updateVisuals: () => void;
  };
  renderingHost?: {
    getScene?: () => any;
  };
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

    if (!_context?.plugin) {
      return {
        success: false,
        entityCount: 0,
        error: "Solar system scene builder context not set",
      };
    }

    try {
      // Activate the solar system plugin to initialize the physics engine and visuals
      _context.plugin.setActive(true);

      // Initialize engine and visuals
      _context.plugin.ensureEngine();
      _context.plugin.ensureVisuals();
      _context.plugin.updateVisuals();

      // For solar system, the "entity count" is the number of celestial bodies
      // Default solar system has Sun, Earth, and potentially Mars
      const entityCount = 2; // Sun + Earth (Mars is optional based on configuration)

      return {
        success: true,
        entityCount,
        message: "Solar system simulation initialized with celestial bodies",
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
