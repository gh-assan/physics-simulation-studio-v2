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

  /** Serialize current world to a JSON-friendly snapshot */
  public serialize(): {
    entities: Array<{
      id: string;
      components: Array<{ type: string; data: any }>;
    }>;
  } {
    return {
      entities: this.entities.map((e) => ({
        id: e.id,
        components: e.snapshotComponents().map((c) => ({
          type: c.constructor.name,
          data: this.serializeComponent(c),
        })),
      })),
    };
  }

  private serializeComponent(c: unknown): any {
    if (c && typeof (c as { toJSON?: () => any }).toJSON === "function") {
      return (c as { toJSON: () => any }).toJSON();
    }
    const data: Record<string, unknown> = {};
    Object.getOwnPropertyNames(c as object).forEach((k) => {
      if (k === "constructor") return;
      const val = (c as Record<string, unknown>)[k];
      if (typeof val !== "function") data[k] = val;
    });
    return data;
  }

  /** Restore world from snapshot using a component factory map */
  public deserialize(
    snapshot: {
      entities: Array<{
        id: string;
        components: Array<{ type: string; data: any }>;
      }>;
    },
    componentFactories: Record<string, (data: any) => any>,
  ): void {
    this.clear();
    const logger = getLogger();
    snapshot.entities.forEach((se) => {
      const entity = new Entity();
      // Override generated id (private readonly at runtime; safe via direct assignment cast)
      (entity as unknown as { id: string }).id = se.id;
      const compArray = Array.isArray(se.components) ? se.components : [];
      compArray.forEach((cSnap) => {
        const factory = componentFactories[cSnap.type];
        if (!factory) {
          logger.warn?.("World.deserialize: unknown component type skipped", {
            type: cSnap.type,
          });
          return;
        }
        try {
          const comp = factory(cSnap.data);
          entity.addComponent(comp);
        } catch {
          /* swallow component restoration errors intentionally */
        }
      });
      this.addEntity(entity);
    });
  }
}
