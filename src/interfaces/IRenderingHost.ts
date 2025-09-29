/**
 * Minimal rendering host surface exposed by core.
 * Provides scene graph operations without embedding domain semantics.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface IRenderingHost {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addObject(id: string, obj: any): void; // Accepts THREE.Object3D (typed loosely to avoid forcing three import into consumers)
  removeObject(id: string): void;
  updateTransform(
    id: string,
    t: {
      position?: { x: number; y: number; z: number };
      rotation?: { x: number; y: number; z: number; w: number };
    },
  ): void;
  ensureInfrastructure(): { added: number; total: number };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  getScene(): any; // returns THREE.Scene (opaque to core consumers)
}
