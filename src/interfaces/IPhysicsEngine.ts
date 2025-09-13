import RAPIER from '@dimforge/rapier3d-compat';

export interface IPhysicsEngine {
  init(): Promise<void>;
  getWorld(): RAPIER.World;
  step(): void;
  isInitialized(): boolean;
}
