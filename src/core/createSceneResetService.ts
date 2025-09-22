import { SafeSceneResetService } from './SafeSceneResetService';
import { ISceneResetService } from '@interfaces/ISceneResetService';

export function createDefaultSceneResetService(): ISceneResetService {
  return new SafeSceneResetService();
}
