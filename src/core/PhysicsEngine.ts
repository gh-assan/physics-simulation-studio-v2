import { World } from '@dimforge/rapier3d-compat';
import { IPhysicsEngine } from '../interfaces/IPhysicsEngine';

export class PhysicsEngine implements IPhysicsEngine {
  private world: World;

  constructor() {
    const gravity = { x: 0.0, y: -9.81, z: 0.0 };
    this.world = new World(gravity);
  }

  public getWorld(): World {
    return this.world;
  }

  public step(): void {
    this.world.step();
  }
}
