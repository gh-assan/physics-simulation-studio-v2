export interface IPhysicsEngine {
  init(): Promise<void>;
  getWorld(): unknown;
  step(): void;
  isInitialized(): boolean;
  setGravity(g: { x: number; y: number; z: number }): void;
  getGravity(): { x: number; y: number; z: number };
  setTimestep(dt: number): void;
  getTimestep(): number;
}
