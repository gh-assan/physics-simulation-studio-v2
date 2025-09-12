import { World } from '@dimforge/rapier3d-compat';

export interface IRenderer {
  update(world: World, deltaTime: number): void;
  clear(): void;
  dispose(): void;
}
