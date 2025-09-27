import { ISceneResetService } from "@interfaces/ISceneResetService";
import { SafeSceneResetService } from "./SafeSceneResetService";

export function createDefaultSceneResetService(): ISceneResetService {
  return new SafeSceneResetService();
}
