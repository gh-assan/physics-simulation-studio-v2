import { Component } from './Component';

export class Entity {
  private components = new Map<new () => Component, Component>();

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
