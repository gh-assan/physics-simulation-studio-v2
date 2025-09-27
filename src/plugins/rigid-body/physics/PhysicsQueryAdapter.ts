// Plugin-local adapter that wraps the generic PhysicsEngine to expose
// rigid-body specific query helpers without polluting the core engine interface.
// These methods are fed by hooks the upgraded PhysicsSystem will maintain
// (e.g., mapping Rapier bodies to entity ids, tracking collision pairs each step).

export interface ActiveBodySnapshot {
  entityId: string;
  translation: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number; w: number };
}

export interface CollisionSnapshot {
  aEntityId: string;
  bEntityId: string;
  impulse?: number;
}

export class PhysicsQueryAdapter {
  private activeBodies: ActiveBodySnapshot[] = [];
  private collisions: CollisionSnapshot[] = [];

  public setActiveBodies(list: ActiveBodySnapshot[]): void {
    this.activeBodies = list;
  }
  public setCollisions(list: CollisionSnapshot[]): void {
    this.collisions = list;
  }

  public consumeActiveBodies(): ActiveBodySnapshot[] {
    return this.activeBodies.slice();
  }
  public consumeCollisions(): CollisionSnapshot[] {
    return this.collisions.slice();
  }
}
