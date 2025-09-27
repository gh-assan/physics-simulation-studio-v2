export interface Impulse {
  vec: { x: number; y: number; z: number };
  point?: { x: number; y: number; z: number };
}

export class ForcesQueue {
  public impulses: Impulse[] = [];

  addImpulse(
    vec: { x: number; y: number; z: number },
    point?: { x: number; y: number; z: number },
  ): void {
    this.impulses.push({
      vec: { x: vec.x, y: vec.y, z: vec.z },
      point: point ? { ...point } : undefined,
    });
  }

  clear(): void {
    this.impulses.length = 0;
  }
}
