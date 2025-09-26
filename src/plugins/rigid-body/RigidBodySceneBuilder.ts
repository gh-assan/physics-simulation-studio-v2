// Task 18: RigidBodySceneBuilder (initial RED support test will expect canBuildScene + buildScene success)
import { ISceneBuilder, SceneType, SceneBuildParams, SceneBuildResult } from '@interfaces/ISceneBuilder';

export class RigidBodySceneBuilder implements ISceneBuilder {
  canBuildScene(scene: SceneType | string): boolean {
    return scene === SceneType.TOWER || scene === 'tower';
  }

  async buildScene(scene: SceneType | string, _params: SceneBuildParams): Promise<SceneBuildResult> {
    // This will later construct the actual tower; for now placeholder success (entity count will be updated in later step)
    if (!this.canBuildScene(scene)) {
      return { success: false, entityCount: 0, message: 'Unsupported scene' };
    }
    return { success: true, entityCount: 0, message: 'Placeholder tower build (to be replaced)' };
  }
}
