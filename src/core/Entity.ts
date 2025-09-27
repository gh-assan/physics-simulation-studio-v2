import { v4 as uuidv4 } from "uuid";
import { Component } from "./Component";

export class Entity {
  public readonly id: string;
  private components = new Map<new () => Component, Component>();

  constructor() {
    this.id = uuidv4();
  }

  public addComponent<T extends Component>(component: T): T {
    this.components.set(
      component.constructor as new () => Component,
      component,
    );
    return component;
  }

  public getComponent<T extends Component>(
    componentType: new () => T,
  ): T | undefined {
    return this.components.get(componentType) as T;
  }

  public hasComponent<T extends Component>(
    componentType: new () => T,
  ): boolean {
    return this.components.has(componentType);
  }

  public removeComponent<T extends Component>(
    componentType: new () => T,
  ): void {
    this.components.delete(componentType);
  }

  /** Internal: iterate component constructor functions (for serialization & inspector). */
  public *componentTypes(): IterableIterator<new () => Component> {
    yield* this.components.keys();
  }

  /** Internal: raw component instances (read-only iteration). */
  public *componentsIter(): IterableIterator<Component> {
    yield* this.components.values();
  }

  /** Internal helper for serialization: plain array snapshot of components */
  public snapshotComponents(): Component[] {
    return Array.from(this.components.values());
  }
}
