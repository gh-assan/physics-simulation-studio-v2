/**
 * Generic scene building interface for plugins
 *
 * This interface allows plugins to declare scene building capabilities
 * without the core Studio class needing plugin-specific knowledge.
 *
 * Part of Task 18 architectural refactor to eliminate core-plugin coupling.
 */

import { ISimulationPlugin } from './ISimulationPlugin';

/**
 * Supported scene types that can be built by plugins
 */
export enum SceneType {
  TOWER = 'tower',
  EMPTY = 'empty'
}

/**
 * Result of a scene building operation
 */
export interface SceneBuildResult {
  /** Whether the scene building operation succeeded */
  success: boolean;
  /** Number of entities created in the scene */
  entityCount: number;
  /** Optional success message */
  message?: string;
  /** Optional error message if success is false */
  error?: string;
}

/**
 * Scene building parameters (extensible per plugin)
 */
export interface SceneBuildParameters {
  [key: string]: any;
}

/**
 * Interface for plugins that can build scenes
 *
 * Extends ISimulationPlugin to add scene building capabilities.
 * This allows the Studio class to delegate scene building to the
 * active plugin without needing plugin-specific knowledge.
 */
export interface ISceneBuilder extends ISimulationPlugin {
  /**
   * Check if this plugin can build the specified scene type
   *
   * @param sceneType - The type of scene to build
   * @returns true if this plugin supports building this scene type
   */
  canBuildScene(sceneType: string): boolean;

  /**
   * Build a scene of the specified type with the given parameters
   *
   * @param sceneType - The type of scene to build
   * @param parameters - Scene-specific parameters
   * @returns Promise resolving to the result of the scene building operation
   */
  buildScene(sceneType: string, parameters: SceneBuildParameters): Promise<SceneBuildResult>;
}
