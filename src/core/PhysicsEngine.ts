import RAPIER from '@dimforge/rapier3d-compat';
import { IPhysicsEngine } from '../interfaces/IPhysicsEngine';

export class PhysicsEngine implements IPhysicsEngine {
  private world: RAPIER.World | null = null;
  private initialized = false;

  constructor() {
    // Don't initialize here - do it in init() method
  }

  public async init(): Promise<void> {
    if (this.initialized) return;

    try {
      await RAPIER.init();
      const gravity = { x: 0.0, y: -9.81, z: 0.0 };
      this.world = new RAPIER.World(gravity);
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
      this.world.step();
    }
  }

  public isInitialized(): boolean {
    return this.initialized;
  }
}
