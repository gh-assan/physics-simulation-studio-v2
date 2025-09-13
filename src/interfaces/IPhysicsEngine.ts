import RAPIER from '@dimforge/rapier3d-compat';

export interface IPhysicsEngine {
  init(): Promise<void>;
  getWorld(): RAPIER.World;
  step(): void;
  isInitialized(): boolean;
  addRigidBody(rigidBodyDesc: RAPIER.RigidBodyDesc): RAPIER.RigidBody;
  removeRigidBody(rigidBody: RAPIER.RigidBody): void;
  addCollider(colliderDesc: RAPIER.ColliderDesc, parent: RAPIER.RigidBody): RAPIER.Collider;
  removeCollider(collider: RAPIER.Collider): void;
  setGravity(g: { x: number; y: number; z: number }): void;
  getGravity(): { x: number; y: number; z: number };
  setTimestep(dt: number): void;
  getTimestep(): number;
}
