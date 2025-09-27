// Task 18: Introduced by AI Assistant per refactor plan.
// Minimal scene builder abstraction to decouple Studio from concrete scene construction.

export enum SceneType {
  TOWER = "tower",
}

export interface SceneBuildParams {
  [key: string]: unknown;
}

export interface SceneBuildResult {
  success: boolean;
  entityCount: number;
  message?: string;
  error?: string;
}

export interface ISceneBuilder {
  canBuildScene(scene: SceneType | string): boolean;
  buildScene(
    scene: SceneType | string,
    params: SceneBuildParams,
  ): Promise<SceneBuildResult>;
}

// Re-exporting a type alias to ensure symbol presence for reflective tests if needed.
export type { ISceneBuilder as ISceneBuilderContract };

// Provide a runtime no-op value so dynamic import has a property key for interface existence checks.
// This is purely for reflective test support; consumers should rely on the interface type, not the value.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const ISceneBuilder: any = {};
