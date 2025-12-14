import { OwnedByPlugin } from "./components/OwnedByPlugin";
import { Entity } from "./Entity";
import { System } from "./System";

export class World {
  private entities: Entity[] = [];
  private systems: System[] = [];
  private ownershipContext: string | null = null;

  private getOwnedBy(entity: Entity): OwnedByPlugin | undefined {
    for (const component of entity.componentsIter()) {
      if (component instanceof OwnedByPlugin) return component;
    }
    return undefined;
  }

  public setOwnershipContext(ownerId: string | null): void {
    this.ownershipContext = ownerId;
  }

  public removeEntitiesOwnedBy(ownerId: string): void {
    this.entities = this.entities.filter((entity) => {
      const ownedBy = this.getOwnedBy(entity);
      return ownedBy?.ownerId !== ownerId;
    });
  }

  public addEntity(entity: Entity): void {
    if (this.ownershipContext && !this.getOwnedBy(entity)) {
      entity.addComponent(new OwnedByPlugin(this.ownershipContext));
    }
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
