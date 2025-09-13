import RAPIER from '@dimforge/rapier3d-compat';
import { IPhysicsEngine } from '../interfaces/IPhysicsEngine';

export class PhysicsEngine implements IPhysicsEngine {
  private world: RAPIER.World | null = null;
  private initialized = false;
  private timestep = 1 / 60;
  private gravity = { x: 0.0, y: -9.81, z: 0.0 };

  constructor() {
    // Don't initialize here - do it in init() method
  }

  public async init(): Promise<void> {
    if (this.initialized) return;

    try {
      await RAPIER.init();
  this.world = new RAPIER.World(this.gravity);
      this.initialized = true;
      console.log('✅ PhysicsEngine: Rapier initialized successfully');
    } catch (error) {
      console.error('❌ PhysicsEngine: Failed to initialize Rapier:', error);
      throw error;
    }
  }

  public getWorld(): RAPIER.World {
    if (!this.world) {
      throw new Error('PhysicsEngine not initialized. Call init() first.');
    }
    return this.world;
  }

  public step(): void {
    if (this.world) {
      this.world.timestep = this.timestep; // rapier property if available
      this.world.step();
    }
  }

  public isInitialized(): boolean {
    return this.initialized;
  }

  public addRigidBody(rigidBodyDesc: RAPIER.RigidBodyDesc): RAPIER.RigidBody {
    if (!this.world) {
      throw new Error('PhysicsEngine not initialized. Call init() first.');
    }
    return (this.world as any).createRigidBody(rigidBodyDesc);
  }

  public removeRigidBody(rigidBody: RAPIER.RigidBody): void {
    if (!this.world) {
      throw new Error('PhysicsEngine not initialized. Call init() first.');
    }
    (this.world as any).removeRigidBody(rigidBody);
  }

  public addCollider(colliderDesc: RAPIER.ColliderDesc, parent: RAPIER.RigidBody): RAPIER.Collider {
    if (!this.world) {
      throw new Error('PhysicsEngine not initialized. Call init() first.');
    }
    return (this.world as any).createCollider(colliderDesc, parent.handle);
  }

  public removeCollider(collider: RAPIER.Collider): void {
    if (!this.world) {
      throw new Error('PhysicsEngine not initialized. Call init() first.');
    }
    (this.world as any).removeCollider(collider);
  }

  public setGravity(g: { x:number;y:number;z:number }): void {
    this.gravity = { ...g };
    if (this.world) {
      this.world.gravity.x = g.x;
      this.world.gravity.y = g.y;
      this.world.gravity.z = g.z;
    }
  }

  public getGravity(): { x:number;y:number;z:number } {
    return { ...this.gravity };
  }

  public setTimestep(dt: number): void {
    if (dt <= 0) return;
    this.timestep = dt;
  }

  public getTimestep(): number {
    return this.timestep;
  }
}
