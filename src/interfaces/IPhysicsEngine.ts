import { World } from '@dimforge/rapier3d-compat';

export interface IPhysicsEngine {
  getWorld(): World;
  step(): void;
}
