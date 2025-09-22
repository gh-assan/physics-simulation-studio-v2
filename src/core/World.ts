import { Entity } from './Entity';
import { System } from './System';
import { getLogger } from './SharedLogger';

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
    this.entities = this.entities.filter(e => e.id !== id);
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
    this.systems.forEach(system => {
      system.execute(this.entities, delta);
    });
  }

  /** Serialize current world to a JSON-friendly snapshot */
  public serialize(): { entities: Array<{ id: string; components: Array<{ type: string; data: any }>}> } {
    return {
      entities: this.entities.map(e => ({
        id: e.id,
        components: (e as any).components ? Array.from((e as any).components.values()).map((c: any) => ({
          type: c.constructor.name,
          data: this.serializeComponent(c)
        })) : []
      }))
    };
  }

  private serializeComponent(c: any): any {
    if (c && typeof c.toJSON === 'function') {
      return c.toJSON();
    }
    const data: any = {};
    Object.getOwnPropertyNames(c).forEach(k => {
      if (k === 'constructor') return;
      const val = (c as any)[k];
      if (typeof val !== 'function') data[k] = val;
    });
    return data;
  }

  /** Restore world from snapshot using a component factory map */
  public deserialize(snapshot: { entities: Array<{ id: string; components: Array<{ type: string; data: any }>}> }, componentFactories: Record<string, (data:any)=>any>): void {
    this.clear();
    const logger = getLogger();
    snapshot.entities.forEach(se => {
      const entity = new Entity();
      // Preserve original id (override auto-generated)
      (entity as any).id = se.id;
      se.components.forEach(cSnap => {
        const factory = componentFactories[cSnap.type];
        if (!factory) {
            logger.warn?.('World.deserialize: unknown component type skipped', { type: cSnap.type });
            return; // skip unknown components
        }
        try {
          const comp = factory(cSnap.data);
          (entity as any).addComponent(comp);
        } catch {/* ignore component restoration errors */}
      });
      this.addEntity(entity);
    });
  }
}
