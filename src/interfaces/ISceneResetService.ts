export interface ISceneResetService {
  reset(
    scene: {
      children?: any[];
      add?: (...objs: any[]) => void;
      remove?: (obj: any) => void;
    },
    ensureInfrastructure?: () => { added: number; total: number },
  ): { removed: number; infraCount: number; skippedInfra: boolean };
}
