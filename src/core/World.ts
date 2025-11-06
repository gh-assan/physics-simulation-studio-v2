import { Entity } from "./Entity";
import { getLogger } from "./SharedLogger";
import { System } from "./System";

export class World {
  private entities: Entity[] = [];
  private systems: System[] = [];

  public addEntity(entity: Entity): void {
    this.entities.push(entity);
  }

  public getEntities(): Entity[] {
    return this.entities;
  }

  /** Remove entity by id; no-op if not present */
  public removeEntity(id: string): void {
    this.entities = this.entities.filter((e) => e.id !== id);
  }

  /** Clear all entities */
  public clear(): void {
    this.entities = [];
  }

  public addSystem(system: System): void {
    this.systems.push(system);
  }

  public getSystems(): System[] {
    return this.systems;
  }

  public run(delta: number): void {
    this.systems.forEach((system) => {
      system.execute(this.entities, delta);
    });
  }
}
