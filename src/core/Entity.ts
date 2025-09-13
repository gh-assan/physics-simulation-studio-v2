import { Component } from './Component';

export class Entity {
  public readonly id: string;
  private components = new Map<new () => Component, Component>();

  constructor() {
    this.id = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }

  public addComponent<T extends Component>(component: T): T {
    this.components.set(component.constructor as new () => Component, component);
    return component;
  }

  public getComponent<T extends Component>(componentType: new () => T): T | undefined {
    return this.components.get(componentType) as T;
  }

  public hasComponent<T extends Component>(componentType: new () => T): boolean {
    return this.components.has(componentType);
  }

  public removeComponent<T extends Component>(componentType: new () => T): void {
    this.components.delete(componentType);
  }
}
